import { and, eq, gt, or } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { plan, subscription } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { isActiveSubscription } from "../../lib/billing/state-machine";
import { getCreemApiKey, getCreemClient } from "../../lib/creem";
import { BillingErrors } from "../../lib/errors/billing";
import { logger } from "../../lib/logger";

/**
 * GET /api/subscriptions/me - Get current user's subscription.
 * Requires authentication.
 */
export async function getMySubscription(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get user's current subscription with plan details
	const [userSubscription] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
			currentPeriodStart: subscription.currentPeriodStart,
			currentPeriodEnd: subscription.currentPeriodEnd,
			trialStart: subscription.trialStart,
			trialEnd: subscription.trialEnd,
			cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
			canceledAt: subscription.canceledAt,
			pausedAt: subscription.pausedAt,
			resumesAt: subscription.resumesAt,
			pastDueAt: subscription.pastDueAt,
			gracePeriodEndsAt: subscription.gracePeriodEndsAt,
			createdAt: subscription.createdAt,
			plan: {
				id: plan.id,
				name: plan.name,
				slug: plan.slug,
				description: plan.description,
				priceCents: plan.priceCents,
				currency: plan.currency,
				interval: plan.interval,
				intervalCount: plan.intervalCount,
				features: plan.features,
			},
		})
		.from(subscription)
		.innerJoin(plan, eq(subscription.planId, plan.id))
		.where(
			and(
				eq(subscription.userId, user.id),
				// Get active, trialing, past_due, paused, or recently canceled
				or(
					eq(subscription.status, "active"),
					eq(subscription.status, "trialing"),
					eq(subscription.status, "past_due"),
					eq(subscription.status, "paused"),
					and(eq(subscription.status, "canceled"), gt(subscription.currentPeriodEnd, new Date()))
				)
			)
		)
		.orderBy(subscription.createdAt)
		.limit(1);

	if (!userSubscription) {
		// Return free tier info instead of error
		return c.json({
			success: true,
			subscription: null,
			tier: "free",
			message: "No active subscription. Using free tier.",
		});
	}

	// Transform price from cents
	const transformedPlan = {
		...userSubscription.plan,
		price: userSubscription.plan.priceCents / 100,
		priceCents: undefined,
	};

	// Calculate derived states
	const isActive = isActiveSubscription(userSubscription.status);
	const isInGracePeriod =
		userSubscription.status === "past_due" && userSubscription.gracePeriodEndsAt !== null;
	const willCancel = userSubscription.cancelAtPeriodEnd;

	return c.json({
		success: true,
		subscription: {
			id: userSubscription.id,
			status: userSubscription.status,
			isActive,
			isInGracePeriod,
			willCancel,
			currentPeriodStart: userSubscription.currentPeriodStart,
			currentPeriodEnd: userSubscription.currentPeriodEnd,
			trialStart: userSubscription.trialStart,
			trialEnd: userSubscription.trialEnd,
			canceledAt: userSubscription.canceledAt,
			pausedAt: userSubscription.pausedAt,
			resumesAt: userSubscription.resumesAt,
			pastDueAt: userSubscription.pastDueAt,
			gracePeriodEndsAt: userSubscription.gracePeriodEndsAt,
			createdAt: userSubscription.createdAt,
			plan: transformedPlan,
		},
	});
}

/**
 * GET /api/subscriptions/portal - Get customer portal URL.
 * Requires authentication and an active subscription.
 */
export async function getCustomerPortal(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get user's subscription with Creem customer ID
	const [userSubscription] = await db
		.select({
			id: subscription.id,
			creemCustomerId: subscription.creemCustomerId,
			status: subscription.status,
		})
		.from(subscription)
		.where(eq(subscription.userId, user.id))
		.orderBy(subscription.createdAt)
		.limit(1);

	if (!userSubscription) {
		throw BillingErrors.subscriptionNotFound();
	}

	if (!userSubscription.creemCustomerId) {
		throw BillingErrors.customerNotFound();
	}

	try {
		const creem = getCreemClient();
		const result = await creem.generateCustomerLinks({
			xApiKey: getCreemApiKey(),
			createCustomerPortalLinkRequestEntity: {
				customerId: userSubscription.creemCustomerId,
			},
		});

		return c.json({
			success: true,
			portalUrl: result.customerPortalLink,
		});
	} catch (error) {
		logger.error({ err: error }, "Failed to generate customer portal link");
		throw BillingErrors.portalUnavailable();
	}
}
