import { and, eq, lt } from "drizzle-orm";
import { db } from "../../db";
import { subscription } from "../../db/schema";
import { creemConfig } from "../creem";
import { logger } from "../logger";
import { billingAudit } from "./audit";

/**
 * Start grace period for a subscription with a failed payment.
 *
 * @param subscriptionId - The subscription ID
 * @param userId - The user ID (for audit logging)
 */
export async function startGracePeriod(subscriptionId: string, userId: string): Promise<void> {
	const now = new Date();
	const gracePeriodEndsAt = new Date(
		now.getTime() + creemConfig.gracePeriodDays * 24 * 60 * 60 * 1000
	);

	await db
		.update(subscription)
		.set({
			status: "past_due",
			pastDueAt: now,
			gracePeriodEndsAt: gracePeriodEndsAt,
			updatedAt: now,
		})
		.where(eq(subscription.id, subscriptionId));

	await billingAudit.gracePeriodStarted(userId, {
		subscriptionId,
		gracePeriodEndsAt: gracePeriodEndsAt.toISOString(),
		gracePeriodDays: creemConfig.gracePeriodDays,
	});

	logger.info(
		{ subscriptionId, gracePeriodEndsAt: gracePeriodEndsAt.toISOString() },
		"Started grace period for subscription"
	);
}

/**
 * End grace period for a subscription (either payment received or period expired).
 *
 * @param subscriptionId - The subscription ID
 * @param newStatus - The new status after grace period ends
 * @param userId - The user ID (for audit logging)
 */
export async function endGracePeriod(
	subscriptionId: string,
	newStatus: "active" | "canceled" | "expired",
	userId: string | null
): Promise<void> {
	const now = new Date();

	await db
		.update(subscription)
		.set({
			status: newStatus,
			pastDueAt: null,
			gracePeriodEndsAt: null,
			updatedAt: now,
			...(newStatus === "canceled" || newStatus === "expired" ? { canceledAt: now } : {}),
		})
		.where(eq(subscription.id, subscriptionId));

	await billingAudit.gracePeriodEnded(userId, {
		subscriptionId,
		newStatus,
		reason: newStatus === "active" ? "payment_received" : "grace_period_expired",
	});

	logger.info({ subscriptionId, newStatus }, "Ended grace period for subscription");
}

/**
 * Process expired grace periods.
 * Should be called by a scheduled job (cron).
 *
 * @returns Number of subscriptions processed
 */
export async function processExpiredGracePeriods(): Promise<number> {
	const now = new Date();

	// Find subscriptions with expired grace periods
	const expiredSubscriptions = await db
		.select({
			id: subscription.id,
			userId: subscription.userId,
		})
		.from(subscription)
		.where(and(eq(subscription.status, "past_due"), lt(subscription.gracePeriodEndsAt, now)));

	let processed = 0;

	for (const sub of expiredSubscriptions) {
		try {
			// Move to expired status
			await endGracePeriod(sub.id, "expired", sub.userId);
			processed++;
		} catch (error) {
			logger.error(
				{ err: error, subscriptionId: sub.id },
				"Failed to process grace period for subscription"
			);
		}
	}

	if (processed > 0) {
		logger.info({ processed }, "Processed expired grace periods");
	}

	return processed;
}

/**
 * Check if a subscription is in grace period.
 *
 * @param subscriptionId - The subscription ID
 * @returns true if in grace period
 */
export async function isInGracePeriod(subscriptionId: string): Promise<boolean> {
	const now = new Date();

	const [sub] = await db
		.select({
			status: subscription.status,
			gracePeriodEndsAt: subscription.gracePeriodEndsAt,
		})
		.from(subscription)
		.where(eq(subscription.id, subscriptionId))
		.limit(1);

	if (!sub) {
		return false;
	}

	return sub.status === "past_due" && sub.gracePeriodEndsAt !== null && sub.gracePeriodEndsAt > now;
}

/**
 * Get grace period status for a subscription.
 *
 * @param subscriptionId - The subscription ID
 */
export async function getGracePeriodStatus(subscriptionId: string): Promise<{
	isInGracePeriod: boolean;
	pastDueAt: Date | null;
	gracePeriodEndsAt: Date | null;
	daysRemaining: number | null;
} | null> {
	const now = new Date();

	const [sub] = await db
		.select({
			status: subscription.status,
			pastDueAt: subscription.pastDueAt,
			gracePeriodEndsAt: subscription.gracePeriodEndsAt,
		})
		.from(subscription)
		.where(eq(subscription.id, subscriptionId))
		.limit(1);

	if (!sub) {
		return null;
	}

	const isActive =
		sub.status === "past_due" && sub.gracePeriodEndsAt !== null && sub.gracePeriodEndsAt > now;

	const daysRemaining =
		isActive && sub.gracePeriodEndsAt
			? Math.ceil((sub.gracePeriodEndsAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
			: null;

	return {
		isInGracePeriod: isActive,
		pastDueAt: sub.pastDueAt,
		gracePeriodEndsAt: sub.gracePeriodEndsAt,
		daysRemaining,
	};
}
