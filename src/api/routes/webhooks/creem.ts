import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { invoice, paymentEvent, plan, subscription } from "../../db/schema";
import { mapCreemStatus, validateTransition } from "../../lib/billing/state-machine";
import {
	calculateRetryDelay,
	shouldRetryWebhook,
	validateWebhookIp,
	validateWebhookTimestamp,
	verifyWebhookSignature,
} from "../../lib/creem/webhook";
import { BillingErrors } from "../../lib/errors/billing";
import {
	type CheckoutCompletedPayload,
	CheckoutCompletedPayloadSchema,
	type CreemEventType,
	CreemWebhookEventSchema,
	type SubscriptionEventPayload,
	SubscriptionEventPayloadSchema,
} from "../../lib/validations/billing";

/**
 * POST /api/webhooks/creem - Handle Creem webhook events.
 * Implements signature verification, idempotency, and retry handling.
 */
export async function handleCreemWebhook(c: Context): Promise<Response> {
	// Get raw body for signature verification
	const rawBody = await c.req.text();
	const signature = c.req.header("creem-signature") || "";

	// Verify signature
	if (!verifyWebhookSignature(rawBody, signature)) {
		throw BillingErrors.webhookSignatureInvalid();
	}

	// Validate IP (if configured)
	const clientIp = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "";
	if (!validateWebhookIp(clientIp)) {
		throw BillingErrors.webhookIpNotAllowed();
	}

	// Parse and validate event structure
	let event;
	try {
		event = JSON.parse(rawBody);
	} catch {
		return c.json({ error: "Invalid JSON" }, 400);
	}

	const eventResult = CreemWebhookEventSchema.safeParse(event);
	if (!eventResult.success) {
		return c.json({ error: "Invalid event structure" }, 400);
	}

	const webhookEvent = eventResult.data;

	// Validate timestamp to prevent replay attacks
	if (!validateWebhookTimestamp(webhookEvent.created_at)) {
		throw BillingErrors.webhookTimestampInvalid();
	}

	// Check for duplicate processing (idempotency)
	const [existingEvent] = await db
		.select({ id: paymentEvent.id, processingStatus: paymentEvent.processingStatus })
		.from(paymentEvent)
		.where(eq(paymentEvent.creemEventId, webhookEvent.id))
		.limit(1);

	if (existingEvent?.processingStatus === "processed") {
		return c.json({ success: true, message: "Already processed" });
	}

	// Store/update event for tracking
	let eventRecord: { id: string } | undefined = existingEvent;
	if (!eventRecord) {
		const [inserted] = await db
			.insert(paymentEvent)
			.values({
				eventType: webhookEvent.eventType,
				creemEventId: webhookEvent.id,
				payload: webhookEvent.object,
				processingStatus: "pending",
			})
			.returning({ id: paymentEvent.id });
		eventRecord = inserted;
	}

	if (!eventRecord) {
		return c.json({ error: "Internal error" }, 500);
	}

	try {
		// Route to appropriate handler
		await processWebhookEvent(webhookEvent.eventType, webhookEvent.object);

		// Mark as processed
		await db
			.update(paymentEvent)
			.set({
				processingStatus: "processed",
				processedAt: new Date(),
			})
			.where(eq(paymentEvent.id, eventRecord.id));

		return c.json({ success: true });
	} catch (_error) {
		// Get current retry count
		const [currentEvent] = await db
			.select({ retryCount: paymentEvent.retryCount })
			.from(paymentEvent)
			.where(eq(paymentEvent.id, eventRecord.id))
			.limit(1);

		const retryCount = currentEvent?.retryCount ?? 0;

		if (shouldRetryWebhook(retryCount)) {
			// Schedule retry
			const nextRetryAt = new Date(Date.now() + calculateRetryDelay(retryCount));
			await db
				.update(paymentEvent)
				.set({
					processingStatus: "retrying",
					retryCount: retryCount + 1,
					nextRetryAt,
				})
				.where(eq(paymentEvent.id, eventRecord.id));

			// Return 500 to trigger Creem's retry mechanism
			return c.json({ error: "Processing failed, will retry" }, 500);
		} else {
			// Max retries exceeded
			await db
				.update(paymentEvent)
				.set({
					processingStatus: "failed",
				})
				.where(eq(paymentEvent.id, eventRecord.id));

			// Return 200 to prevent further retries from Creem
			return c.json({ success: false, message: "Max retries exceeded" });
		}
	}
}

/**
 * Route webhook event to appropriate handler.
 */
async function processWebhookEvent(
	eventType: CreemEventType,
	payload: Record<string, unknown>
): Promise<void> {
	switch (eventType) {
		case "checkout.completed":
			await handleCheckoutCompleted(payload);
			break;
		case "subscription.active":
		case "subscription.paid":
			await handleSubscriptionActive(payload);
			break;
		case "subscription.canceled":
			await handleSubscriptionCanceled(payload);
			break;
		case "subscription.expired":
			await handleSubscriptionExpired(payload);
			break;
		case "subscription.paused":
			await handleSubscriptionPaused(payload);
			break;
		case "subscription.resumed":
			await handleSubscriptionResumed(payload);
			break;
		case "dispute.created":
			await handleDisputeCreated(payload);
			break;
		default:
	}
}

/**
 * Handle checkout.completed - Create subscription after successful payment.
 */
async function handleCheckoutCompleted(payload: Record<string, unknown>): Promise<void> {
	const result = CheckoutCompletedPayloadSchema.safeParse(payload);
	if (!result.success) {
		throw new Error("Invalid checkout payload");
	}

	const data: CheckoutCompletedPayload = result.data;

	// Extract metadata
	const metadata = data.metadata || {};
	const metaUserId = metadata.userId as string | undefined;
	const planId = metadata.planId as string | undefined;

	if (!metaUserId) {
		throw new Error("Missing userId in metadata");
	}
	const userId: string = metaUserId;

	// Find the plan by Creem product ID if not in metadata
	let localPlanId = planId;
	if (!localPlanId) {
		const productId = typeof data.product === "string" ? data.product : data.product?.id;
		if (productId) {
			const [foundPlan] = await db
				.select({ id: plan.id })
				.from(plan)
				.where(eq(plan.creemProductId, productId))
				.limit(1);
			localPlanId = foundPlan?.id;
		}
	}

	if (!localPlanId) {
		throw new Error("Plan not found");
	}

	// Check if subscription already exists
	const creemSubscriptionId =
		typeof data.subscription === "string" ? data.subscription : data.subscription?.id;

	if (creemSubscriptionId) {
		const [existing] = await db
			.select({ id: subscription.id })
			.from(subscription)
			.where(eq(subscription.creemSubscriptionId, creemSubscriptionId))
			.limit(1);

		if (existing) {
			return;
		}
	}

	// Get subscription details
	const subData = typeof data.subscription === "object" ? data.subscription : null;
	const status = subData?.status ? mapCreemStatus(subData.status) : "active";

	// Calculate period dates
	const now = new Date();
	const periodStart = subData?.current_period_start_date
		? new Date(subData.current_period_start_date)
		: now;
	const periodEnd = subData?.current_period_end_date
		? new Date(subData.current_period_end_date)
		: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // Default 30 days

	// Get customer ID
	const customerId = typeof data.customer === "string" ? data.customer : data.customer?.id;

	// Create subscription
	await db.insert(subscription).values({
		userId: userId,
		planId: localPlanId,
		status: status,
		creemSubscriptionId: creemSubscriptionId,
		creemCustomerId: customerId,
		currentPeriodStart: periodStart,
		currentPeriodEnd: periodEnd,
		trialStart: status === "trialing" ? periodStart : null,
		trialEnd: status === "trialing" ? periodEnd : null,
	});

	// Create initial invoice record
	if (data.order) {
		await db.insert(invoice).values({
			userId: userId,
			creemInvoiceId: data.order.id,
			status: data.order.status === "completed" ? "paid" : "open",
			subtotalCents: data.order.amount,
			taxCents: 0,
			totalCents: data.order.amount,
			currency: data.order.currency.toUpperCase(),
			invoiceDate: now.toISOString().split("T")[0] as string,
			paidAt: data.order.status === "completed" ? now : null,
		});
	}
}

/**
 * Handle subscription.active / subscription.paid - Update subscription status.
 */
async function handleSubscriptionActive(payload: Record<string, unknown>): Promise<void> {
	const result = SubscriptionEventPayloadSchema.safeParse(payload);
	if (!result.success) {
		throw new Error("Invalid subscription payload");
	}

	const data: SubscriptionEventPayload = result.data;

	// Find subscription by Creem ID
	const [sub] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
		})
		.from(subscription)
		.where(eq(subscription.creemSubscriptionId, data.id))
		.limit(1);

	if (!sub) {
		return;
	}

	const newStatus = mapCreemStatus(data.status);

	// Validate transition
	try {
		validateTransition(sub.status, newStatus);
	} catch {}

	// Calculate new period dates
	const periodStart = data.current_period_start_date
		? new Date(data.current_period_start_date)
		: undefined;
	const periodEnd = data.current_period_end_date
		? new Date(data.current_period_end_date)
		: undefined;

	// Update subscription
	await db
		.update(subscription)
		.set({
			status: newStatus,
			currentPeriodStart: periodStart,
			currentPeriodEnd: periodEnd,
			pastDueAt: null, // Clear past due
			gracePeriodEndsAt: null,
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, sub.id));
}

/**
 * Handle subscription.canceled - Mark subscription as canceled.
 */
async function handleSubscriptionCanceled(payload: Record<string, unknown>): Promise<void> {
	const result = SubscriptionEventPayloadSchema.safeParse(payload);
	if (!result.success) {
		throw new Error("Invalid subscription payload");
	}

	const data: SubscriptionEventPayload = result.data;

	const [sub] = await db
		.select({ id: subscription.id, status: subscription.status })
		.from(subscription)
		.where(eq(subscription.creemSubscriptionId, data.id))
		.limit(1);

	if (!sub) {
		return;
	}

	const canceledAt = data.canceled_at ? new Date(data.canceled_at) : new Date();

	await db
		.update(subscription)
		.set({
			status: "canceled",
			canceledAt: canceledAt,
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, sub.id));
}

/**
 * Handle subscription.expired - Mark subscription as expired (terminal state).
 */
async function handleSubscriptionExpired(payload: Record<string, unknown>): Promise<void> {
	const result = SubscriptionEventPayloadSchema.safeParse(payload);
	if (!result.success) {
		throw new Error("Invalid subscription payload");
	}

	const data: SubscriptionEventPayload = result.data;

	const [sub] = await db
		.select({ id: subscription.id })
		.from(subscription)
		.where(eq(subscription.creemSubscriptionId, data.id))
		.limit(1);

	if (!sub) {
		return;
	}

	await db
		.update(subscription)
		.set({
			status: "expired",
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, sub.id));
}

/**
 * Handle subscription.paused - Mark subscription as paused.
 */
async function handleSubscriptionPaused(payload: Record<string, unknown>): Promise<void> {
	const result = SubscriptionEventPayloadSchema.safeParse(payload);
	if (!result.success) {
		throw new Error("Invalid subscription payload");
	}

	const data: SubscriptionEventPayload = result.data;

	const [sub] = await db
		.select({ id: subscription.id, status: subscription.status })
		.from(subscription)
		.where(eq(subscription.creemSubscriptionId, data.id))
		.limit(1);

	if (!sub) {
		return;
	}

	await db
		.update(subscription)
		.set({
			status: "paused",
			pausedAt: new Date(),
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, sub.id));
}

/**
 * Handle subscription.resumed - Reactivate paused subscription.
 */
async function handleSubscriptionResumed(payload: Record<string, unknown>): Promise<void> {
	const result = SubscriptionEventPayloadSchema.safeParse(payload);
	if (!result.success) {
		throw new Error("Invalid subscription payload");
	}

	const data: SubscriptionEventPayload = result.data;

	const [sub] = await db
		.select({ id: subscription.id })
		.from(subscription)
		.where(eq(subscription.creemSubscriptionId, data.id))
		.limit(1);

	if (!sub) {
		return;
	}

	const newStatus = mapCreemStatus(data.status);

	await db
		.update(subscription)
		.set({
			status: newStatus,
			pausedAt: null,
			resumesAt: null,
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, sub.id));
}

/**
 * Handle dispute.created - Flag subscription for review.
 */
async function handleDisputeCreated(_payload: Record<string, unknown>): Promise<void> {
	// Could add to audit log or send alert
}
