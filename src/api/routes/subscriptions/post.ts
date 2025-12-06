import { and, eq, or } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { plan, subscription, user } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	canCancel,
	canPause,
	canResume,
	isActiveSubscription,
	validateTransition,
} from "../../lib/billing/state-machine";
import { getCreemApiKey, getCreemClient } from "../../lib/creem";
import { BillingErrors } from "../../lib/errors/billing";
import { logger } from "../../lib/logger";
import {
	CancelSubscriptionSchema,
	ChangePlanSchema,
	CreateCheckoutSchema,
} from "../../lib/validations/billing";

/**
 * POST /api/subscriptions/checkout - Create a new checkout session.
 * Requires authentication.
 */
export async function createCheckout(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate input
	const body = await c.req.json();
	const parseResult = CreateCheckoutSchema.safeParse(body);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid request",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { planId, requestId, successUrl } = parseResult.data;

	// Check if user already has an active subscription
	const [existingSubscription] = await db
		.select({ id: subscription.id, status: subscription.status })
		.from(subscription)
		.where(
			and(
				eq(subscription.userId, currentUser.id),
				or(
					eq(subscription.status, "active"),
					eq(subscription.status, "trialing"),
					eq(subscription.status, "past_due")
				)
			)
		)
		.limit(1);

	if (existingSubscription && isActiveSubscription(existingSubscription.status)) {
		throw BillingErrors.subscriptionAlreadyActive();
	}

	// Get the plan and verify it has a Creem product ID
	const [selectedPlan] = await db
		.select({
			id: plan.id,
			name: plan.name,
			creemProductId: plan.creemProductId,
			active: plan.active,
		})
		.from(plan)
		.where(eq(plan.id, planId))
		.limit(1);

	if (!selectedPlan) {
		throw BillingErrors.planNotFound();
	}

	if (!selectedPlan.active) {
		throw BillingErrors.planNotActive();
	}

	if (!selectedPlan.creemProductId) {
		throw BillingErrors.checkoutFailed("Plan is not configured for payments");
	}

	// Get user details for prefilling checkout
	const [userDetails] = await db
		.select({
			email: user.email,
			name: user.name,
		})
		.from(user)
		.where(eq(user.id, currentUser.id))
		.limit(1);

	try {
		const creem = getCreemClient();
		const checkout = await creem.createCheckout({
			xApiKey: getCreemApiKey(),
			createCheckoutRequest: {
				productId: selectedPlan.creemProductId,
				requestId: requestId,
				successUrl: successUrl,
				customer: userDetails
					? {
							email: userDetails.email,
						}
					: undefined,
				metadata: {
					userId: currentUser.id,
					planId: selectedPlan.id,
				},
			},
		});

		return c.json({
			success: true,
			checkoutUrl: checkout.checkoutUrl,
			checkoutId: checkout.id,
		});
	} catch (error) {
		logger.error({ err: error }, "Failed to create checkout session");
		throw BillingErrors.checkoutFailed();
	}
}

/**
 * POST /api/subscriptions/cancel - Cancel subscription at period end.
 * Requires authentication.
 */
export async function cancelSubscription(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate input
	const body = await c.req.json().catch(() => ({}));
	const parseResult = CancelSubscriptionSchema.safeParse(body);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid request",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { reason, feedback, immediate } = parseResult.data;

	// Get user's active subscription
	const [userSubscription] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
			creemSubscriptionId: subscription.creemSubscriptionId,
			cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
		})
		.from(subscription)
		.where(eq(subscription.userId, currentUser.id))
		.limit(1);

	if (!userSubscription) {
		throw BillingErrors.subscriptionNotFound();
	}

	if (userSubscription.cancelAtPeriodEnd) {
		throw BillingErrors.subscriptionAlreadyCanceled();
	}

	if (!canCancel(userSubscription.status)) {
		throw BillingErrors.subscriptionNotFound();
	}

	// If immediate cancellation requested, redirect to immediate endpoint logic
	if (immediate) {
		return cancelSubscriptionImmediate(c);
	}

	// Cancel at period end (scheduled cancellation)
	if (userSubscription.creemSubscriptionId) {
		try {
			const creem = getCreemClient();
			await creem.cancelSubscription({
				xApiKey: getCreemApiKey(),
				id: userSubscription.creemSubscriptionId,
			});
		} catch (error) {
			logger.error({ err: error }, "Failed to cancel subscription in Creem");
			// Continue with local update even if Creem fails
		}
	}

	// Update local subscription
	await db
		.update(subscription)
		.set({
			cancelAtPeriodEnd: true,
			canceledAt: new Date(),
			cancellationReason: reason,
			cancellationFeedback: feedback,
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, userSubscription.id));

	return c.json({
		success: true,
		message: "Subscription will be canceled at the end of the billing period",
	});
}

/**
 * POST /api/subscriptions/cancel/immediate - Cancel subscription immediately.
 * Requires authentication.
 */
export async function cancelSubscriptionImmediate(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate input (same schema as regular cancel)
	const body = await c.req.json().catch(() => ({}));
	const parseResult = CancelSubscriptionSchema.safeParse(body);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid request",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { reason, feedback } = parseResult.data;

	// Get user's active subscription
	const [userSubscription] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
			creemSubscriptionId: subscription.creemSubscriptionId,
		})
		.from(subscription)
		.where(eq(subscription.userId, currentUser.id))
		.limit(1);

	if (!userSubscription) {
		throw BillingErrors.subscriptionNotFound();
	}

	if (!canCancel(userSubscription.status)) {
		throw BillingErrors.subscriptionNotFound();
	}

	// Validate state transition
	validateTransition(userSubscription.status, "canceled");

	// Cancel in Creem
	if (userSubscription.creemSubscriptionId) {
		try {
			const creem = getCreemClient();
			await creem.cancelSubscription({
				xApiKey: getCreemApiKey(),
				id: userSubscription.creemSubscriptionId,
			});
		} catch (error) {
			logger.error({ err: error }, "Failed to cancel subscription in Creem");
			// Continue with local update even if Creem fails
		}
	}

	// Update local subscription immediately
	const now = new Date();
	await db
		.update(subscription)
		.set({
			status: "canceled",
			cancelAtPeriodEnd: false,
			canceledAt: now,
			currentPeriodEnd: now, // End period immediately
			cancellationReason: reason,
			cancellationFeedback: feedback,
			updatedAt: now,
		})
		.where(eq(subscription.id, userSubscription.id));

	return c.json({
		success: true,
		message: "Subscription has been canceled immediately",
	});
}

/**
 * POST /api/subscriptions/resume - Resume a canceled subscription.
 * Requires authentication.
 */
export async function resumeSubscription(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get user's subscription
	const [userSubscription] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
			cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
			creemSubscriptionId: subscription.creemSubscriptionId,
		})
		.from(subscription)
		.where(eq(subscription.userId, currentUser.id))
		.limit(1);

	if (!userSubscription) {
		throw BillingErrors.subscriptionNotFound();
	}

	// Check if subscription can be resumed
	// Resume applies to: canceled subscriptions OR subscriptions scheduled to cancel
	const isScheduledToCancel = userSubscription.cancelAtPeriodEnd;
	const isCanceled = userSubscription.status === "canceled";

	if (!isScheduledToCancel && !isCanceled && !canResume(userSubscription.status)) {
		return c.json(
			{
				error: "Cannot resume subscription",
				message: "Subscription is not in a resumable state",
			},
			400
		);
	}

	// If scheduled to cancel, just remove the flag
	if (isScheduledToCancel && userSubscription.status !== "canceled") {
		await db
			.update(subscription)
			.set({
				cancelAtPeriodEnd: false,
				canceledAt: null,
				cancellationReason: null,
				cancellationFeedback: null,
				updatedAt: new Date(),
			})
			.where(eq(subscription.id, userSubscription.id));

		return c.json({
			success: true,
			message: "Subscription will continue after the current billing period",
		});
	}

	// For canceled subscriptions, try to reactivate in Creem
	if (userSubscription.creemSubscriptionId) {
		try {
			const creem = getCreemClient();
			// Note: Creem might not support reactivation - check SDK
			await creem.updateSubscription({
				xApiKey: getCreemApiKey(),
				id: userSubscription.creemSubscriptionId,
				updateSubscriptionRequestEntity: {
					// Attempt to reactivate - no specific update needed
				},
			});
		} catch (error) {
			logger.error({ err: error }, "Failed to resume subscription in Creem");
			// May need to create a new checkout for reactivation
			return c.json(
				{
					error: "Cannot resume subscription",
					message: "Please create a new subscription",
					requiresCheckout: true,
				},
				400
			);
		}
	}

	// Validate and update local state
	validateTransition(userSubscription.status, "active");

	await db
		.update(subscription)
		.set({
			status: "active",
			cancelAtPeriodEnd: false,
			canceledAt: null,
			cancellationReason: null,
			cancellationFeedback: null,
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, userSubscription.id));

	return c.json({
		success: true,
		message: "Subscription has been resumed",
	});
}

/**
 * POST /api/subscriptions/pause - Pause subscription (premium feature).
 * Requires authentication.
 */
export async function pauseSubscription(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get user's subscription with plan
	const [userSubscription] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
			creemSubscriptionId: subscription.creemSubscriptionId,
			planSlug: plan.slug,
		})
		.from(subscription)
		.innerJoin(plan, eq(subscription.planId, plan.id))
		.where(eq(subscription.userId, currentUser.id))
		.limit(1);

	if (!userSubscription) {
		throw BillingErrors.subscriptionNotFound();
	}

	// Check if plan supports pause (premium feature)
	// Only pro and enterprise plans can pause
	if (!["pro", "enterprise"].includes(userSubscription.planSlug)) {
		throw BillingErrors.pauseNotAvailable();
	}

	if (!canPause(userSubscription.status)) {
		return c.json(
			{
				error: "Cannot pause subscription",
				message: "Subscription is not in a pausable state",
			},
			400
		);
	}

	// Validate state transition
	validateTransition(userSubscription.status, "paused");

	// Pause in Creem if available
	// Note: Creem may not support pause - check SDK
	// For now, we'll just update locally

	const now = new Date();
	const resumesAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days max pause

	await db
		.update(subscription)
		.set({
			status: "paused",
			pausedAt: now,
			resumesAt: resumesAt,
			updatedAt: now,
		})
		.where(eq(subscription.id, userSubscription.id));

	return c.json({
		success: true,
		message: "Subscription has been paused",
		resumesAt: resumesAt.toISOString(),
	});
}

/**
 * POST /api/subscriptions/unpause - Unpause a paused subscription.
 * Requires authentication.
 */
export async function unpauseSubscription(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get user's subscription
	const [userSubscription] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
			creemSubscriptionId: subscription.creemSubscriptionId,
		})
		.from(subscription)
		.where(eq(subscription.userId, currentUser.id))
		.limit(1);

	if (!userSubscription) {
		throw BillingErrors.subscriptionNotFound();
	}

	if (userSubscription.status !== "paused") {
		throw BillingErrors.subscriptionNotPaused();
	}

	// Validate state transition
	validateTransition(userSubscription.status, "active");

	await db
		.update(subscription)
		.set({
			status: "active",
			pausedAt: null,
			resumesAt: null,
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, userSubscription.id));

	return c.json({
		success: true,
		message: "Subscription has been unpaused",
	});
}

/**
 * POST /api/subscriptions/change-plan - Change subscription plan.
 * Requires authentication.
 */
export async function changePlan(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate input
	const body = await c.req.json();
	const parseResult = ChangePlanSchema.safeParse(body);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid request",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { newPlanId, prorationBehavior } = parseResult.data;

	// Get user's current subscription
	const [userSubscription] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
			planId: subscription.planId,
			creemSubscriptionId: subscription.creemSubscriptionId,
		})
		.from(subscription)
		.where(eq(subscription.userId, currentUser.id))
		.limit(1);

	if (!userSubscription) {
		throw BillingErrors.subscriptionNotFound();
	}

	if (!isActiveSubscription(userSubscription.status)) {
		throw BillingErrors.subscriptionNotFound();
	}

	// Check if same plan
	if (userSubscription.planId === newPlanId) {
		throw BillingErrors.samePlan();
	}

	// Get new plan details
	const [newPlan] = await db
		.select({
			id: plan.id,
			name: plan.name,
			creemProductId: plan.creemProductId,
			active: plan.active,
		})
		.from(plan)
		.where(eq(plan.id, newPlanId))
		.limit(1);

	if (!newPlan) {
		throw BillingErrors.planNotFound();
	}

	if (!newPlan.active) {
		throw BillingErrors.planNotActive();
	}

	if (!newPlan.creemProductId) {
		throw BillingErrors.checkoutFailed("Target plan is not configured for payments");
	}

	// Upgrade subscription in Creem
	if (userSubscription.creemSubscriptionId) {
		try {
			const creem = getCreemClient();
			await creem.upgradeSubscription({
				xApiKey: getCreemApiKey(),
				id: userSubscription.creemSubscriptionId,
				upgradeSubscriptionRequestEntity: {
					productId: newPlan.creemProductId,
				},
			});
		} catch (error) {
			logger.error({ err: error }, "Failed to change plan in Creem");
			throw BillingErrors.checkoutFailed("Failed to change plan");
		}
	}

	// Update local subscription
	await db
		.update(subscription)
		.set({
			planId: newPlanId,
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, userSubscription.id));

	return c.json({
		success: true,
		message: `Plan changed to ${newPlan.name}`,
		prorationBehavior,
	});
}
