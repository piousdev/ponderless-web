import { and, eq, gt, or, sql } from "drizzle-orm";
import type { Context, MiddlewareHandler, Next } from "hono";
import { db } from "../db";
import { plan, subscription, subscriptionUsage } from "../db/schema";
import type { AuthVariables } from "../lib/auth/middleware";
import { isActiveSubscription } from "../lib/billing/state-machine";
import { BillingErrors } from "../lib/errors/billing";
import type { PlanFeatures } from "../lib/validations/billing";

/**
 * Free tier default limits.
 * Used when user has no subscription.
 */
const FREE_TIER_LIMITS: PlanFeatures = {
	dailyExerciseLimit: 5,
	dailyRepetitionLimit: 20,
	moduleAccess: [], // Empty = basic modules only
	extendedModeEnabled: false,
	aiCoachEnabled: false,
	offlineModeEnabled: false,
	progressAnalytics: false,
	streakProtection: false,
	prioritySupport: false,
};

/**
 * Extended context with subscription info.
 */
export interface BillingVariables extends AuthVariables {
	subscription?: {
		id: string;
		status: string;
		planId: string;
		features: PlanFeatures;
	};
	isFreeTier: boolean;
}

/**
 * Middleware to load user's subscription and plan features.
 * Sets subscription info in context for downstream handlers.
 */
export const loadSubscription: MiddlewareHandler<{
	Variables: BillingVariables;
}> = async (c: Context, next: Next) => {
	const user = c.get("user");

	if (!user) {
		c.set("isFreeTier", true);
		await next();
		return;
	}

	// Get user's active subscription with plan features
	const [userSubscription] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
			planId: subscription.planId,
			features: plan.features,
			currentPeriodEnd: subscription.currentPeriodEnd,
			gracePeriodEndsAt: subscription.gracePeriodEndsAt,
		})
		.from(subscription)
		.innerJoin(plan, eq(subscription.planId, plan.id))
		.where(
			and(
				eq(subscription.userId, user.id),
				or(
					eq(subscription.status, "active"),
					eq(subscription.status, "trialing"),
					// Past due still has access during grace period
					and(eq(subscription.status, "past_due"), gt(subscription.gracePeriodEndsAt, new Date()))
				)
			)
		)
		.orderBy(subscription.createdAt)
		.limit(1);

	if (userSubscription && isActiveSubscription(userSubscription.status)) {
		c.set("subscription", {
			id: userSubscription.id,
			status: userSubscription.status,
			planId: userSubscription.planId,
			features: userSubscription.features as PlanFeatures,
		});
		c.set("isFreeTier", false);
	} else {
		c.set("isFreeTier", true);
	}

	await next();
};

/**
 * Get effective features for the current user.
 * Returns subscription features or free tier defaults.
 */
export function getEffectiveFeatures(c: Context<{ Variables: BillingVariables }>): PlanFeatures {
	const sub = c.get("subscription");
	return sub?.features || FREE_TIER_LIMITS;
}

/**
 * Middleware factory to require an active subscription.
 */
export const requireActiveSubscription: MiddlewareHandler<{
	Variables: BillingVariables;
}> = async (c: Context, next: Next) => {
	const sub = c.get("subscription");

	if (!sub || !isActiveSubscription(sub.status)) {
		throw BillingErrors.subscriptionNotFound();
	}

	await next();
};

/**
 * Middleware factory to require a specific feature.
 */
export function requireFeature(
	featureName: keyof PlanFeatures
): MiddlewareHandler<{ Variables: BillingVariables }> {
	return async (c: Context, next: Next) => {
		const features = getEffectiveFeatures(c);
		const featureValue = features[featureName];

		// Check if feature is enabled (boolean features)
		if (typeof featureValue === "boolean" && !featureValue) {
			throw BillingErrors.featureNotAvailable(featureName);
		}

		await next();
	};
}

/**
 * Check and enforce daily exercise limit.
 * Increments counter and throws if limit exceeded.
 */
export async function checkExerciseLimit(
	c: Context<{ Variables: BillingVariables }>
): Promise<void> {
	const user = c.get("user");
	const sub = c.get("subscription");
	const features = getEffectiveFeatures(c);

	// Unlimited if null
	if (features.dailyExerciseLimit === null) {
		return;
	}

	if (!user) {
		throw BillingErrors.dailyExerciseLimitExceeded(features.dailyExerciseLimit);
	}

	const today = new Date().toISOString().split("T")[0] as string;

	// Get or create today's usage record
	const [usage] = await db
		.select({
			id: subscriptionUsage.id,
			exerciseCount: subscriptionUsage.exerciseCount,
		})
		.from(subscriptionUsage)
		.where(
			and(
				eq(subscriptionUsage.subscriptionId, sub?.id ?? ""),
				eq(subscriptionUsage.usageDate, today)
			)
		)
		.limit(1);

	const currentCount = usage?.exerciseCount || 0;

	if (currentCount >= features.dailyExerciseLimit) {
		throw BillingErrors.dailyExerciseLimitExceeded(features.dailyExerciseLimit);
	}
}

/**
 * Increment exercise counter after successful exercise completion.
 */
export async function incrementExerciseCount(
	c: Context<{ Variables: BillingVariables }>
): Promise<void> {
	const sub = c.get("subscription");

	if (!sub) {
		// Free tier - could track in different way if needed
		return;
	}

	const today = new Date().toISOString().split("T")[0] as string;

	// Upsert usage record
	await db
		.insert(subscriptionUsage)
		.values({
			subscriptionId: sub.id,
			usageDate: today,
			exerciseCount: 1,
			repetitionCount: 0,
		})
		.onConflictDoUpdate({
			target: [subscriptionUsage.subscriptionId, subscriptionUsage.usageDate],
			set: {
				exerciseCount: sql`${subscriptionUsage.exerciseCount} + 1`,
				updatedAt: new Date(),
			},
		});
}

/**
 * Check and enforce daily repetition limit.
 */
export async function checkRepetitionLimit(
	c: Context<{ Variables: BillingVariables }>
): Promise<void> {
	const sub = c.get("subscription");
	const features = getEffectiveFeatures(c);

	// Unlimited if null
	if (features.dailyRepetitionLimit === null) {
		return;
	}

	if (!sub) {
		throw BillingErrors.dailyRepetitionLimitExceeded(features.dailyRepetitionLimit);
	}

	const today = new Date().toISOString().split("T")[0] as string;

	const [usage] = await db
		.select({
			repetitionCount: subscriptionUsage.repetitionCount,
		})
		.from(subscriptionUsage)
		.where(
			and(eq(subscriptionUsage.subscriptionId, sub.id), eq(subscriptionUsage.usageDate, today))
		)
		.limit(1);

	const currentCount = usage?.repetitionCount || 0;

	if (currentCount >= features.dailyRepetitionLimit) {
		throw BillingErrors.dailyRepetitionLimitExceeded(features.dailyRepetitionLimit);
	}
}

/**
 * Increment repetition counter.
 */
export async function incrementRepetitionCount(
	c: Context<{ Variables: BillingVariables }>,
	count: number = 1
): Promise<void> {
	const sub = c.get("subscription");

	if (!sub) {
		return;
	}

	const today = new Date().toISOString().split("T")[0] as string;

	await db
		.insert(subscriptionUsage)
		.values({
			subscriptionId: sub.id,
			usageDate: today,
			exerciseCount: 0,
			repetitionCount: count,
		})
		.onConflictDoUpdate({
			target: [subscriptionUsage.subscriptionId, subscriptionUsage.usageDate],
			set: {
				repetitionCount: sql`${subscriptionUsage.repetitionCount} + ${count}`,
				updatedAt: new Date(),
			},
		});
}

/**
 * Check if user has access to a specific module.
 */
export function hasModuleAccess(
	c: Context<{ Variables: BillingVariables }>,
	moduleId: string
): boolean {
	const features = getEffectiveFeatures(c);

	// "all" means unlimited access
	if (features.moduleAccess === "all") {
		return true;
	}

	// Check if module is in allowed list
	return features.moduleAccess.includes(moduleId);
}

/**
 * Middleware factory to require access to a specific module.
 */
export function requireModuleAccess(
	moduleId: string
): MiddlewareHandler<{ Variables: BillingVariables }> {
	return async (c: Context, next: Next) => {
		if (!hasModuleAccess(c, moduleId)) {
			throw BillingErrors.featureNotAvailable(`module:${moduleId}`);
		}

		await next();
	};
}

/**
 * Get current usage stats for the user.
 */
export async function getUsageStats(c: Context<{ Variables: BillingVariables }>): Promise<{
	exerciseCount: number;
	exerciseLimit: number | null;
	repetitionCount: number;
	repetitionLimit: number | null;
}> {
	const sub = c.get("subscription");
	const features = getEffectiveFeatures(c);

	if (!sub) {
		return {
			exerciseCount: 0,
			exerciseLimit: features.dailyExerciseLimit,
			repetitionCount: 0,
			repetitionLimit: features.dailyRepetitionLimit,
		};
	}

	const today = new Date().toISOString().split("T")[0] as string;

	const [usage] = await db
		.select({
			exerciseCount: subscriptionUsage.exerciseCount,
			repetitionCount: subscriptionUsage.repetitionCount,
		})
		.from(subscriptionUsage)
		.where(
			and(eq(subscriptionUsage.subscriptionId, sub.id), eq(subscriptionUsage.usageDate, today))
		)
		.limit(1);

	return {
		exerciseCount: usage?.exerciseCount || 0,
		exerciseLimit: features.dailyExerciseLimit,
		repetitionCount: usage?.repetitionCount || 0,
		repetitionLimit: features.dailyRepetitionLimit,
	};
}
