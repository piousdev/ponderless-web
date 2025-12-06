import { eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { streak, streakTokenTransaction } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { UseFreezeTokenSchema } from "../../lib/validations/streak";
import { type BillingVariables, getEffectiveFeatures } from "../../middleware/billing";

type StreakContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * POST /api/streaks/freeze - Use a freeze token to protect the streak.
 */
export async function useFreezeToken(c: StreakContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate body
	const bodyResult = UseFreezeTokenSchema.safeParse(await c.req.json().catch(() => ({})));
	if (!bodyResult.success) {
		return c.json(
			{ error: "Invalid request body", details: bodyResult.error.flatten().fieldErrors },
			400
		);
	}

	const { reason } = bodyResult.data;
	const features = getEffectiveFeatures(c);

	// Get user's current streak
	const [userStreak] = await db
		.select({
			id: streak.id,
			currentStreak: streak.currentStreak,
			freezeTokensAvailable: streak.freezeTokensAvailable,
			lastCompletedDate: streak.lastCompletedDate,
		})
		.from(streak)
		.where(eq(streak.userId, user.id))
		.limit(1);

	if (!userStreak) {
		return c.json({ error: "No streak record found" }, 404);
	}

	// Free users: max 1 token, Premium: unlimited
	const effectiveTokens = features.streakProtection
		? userStreak.freezeTokensAvailable
		: Math.min(userStreak.freezeTokensAvailable, 1);

	if (effectiveTokens <= 0) {
		return c.json(
			{
				error: "No freeze tokens available",
				code: "NO_TOKENS",
				tokensAvailable: 0,
				isPremium: features.streakProtection,
			},
			400
		);
	}

	// Check if streak is at risk (yesterday was the last completed day)
	const today = new Date().toISOString().split("T")[0] as string;
	const lastCompleted = userStreak.lastCompletedDate;

	if (lastCompleted) {
		const lastCompletedDate = new Date(lastCompleted);
		const todayDate = new Date(today);
		const daysDiff = Math.floor(
			(todayDate.getTime() - lastCompletedDate.getTime()) / (1000 * 60 * 60 * 24)
		);

		if (daysDiff === 0) {
			return c.json(
				{
					error: "Streak is active - no need to use a freeze token",
					code: "STREAK_ACTIVE",
					lastCompletedDate,
				},
				400
			);
		}

		if (daysDiff > 1) {
			return c.json(
				{
					error: "Streak already broken - cannot use freeze token",
					code: "STREAK_BROKEN",
					lastCompletedDate,
					daysMissed: daysDiff,
				},
				400
			);
		}
	}

	// Use the freeze token in a transaction
	const newBalance = userStreak.freezeTokensAvailable - 1;
	const transactionReason = reason || "Manual freeze token use";

	await db.transaction(async (tx) => {
		// Update streak record
		await tx
			.update(streak)
			.set({
				freezeTokensAvailable: sql`${streak.freezeTokensAvailable} - 1`,
				freezeTokensUsedTotal: sql`${streak.freezeTokensUsedTotal} + 1`,
				lastFreezeUsedAt: new Date(),
				// Set lastCompletedDate to today to maintain streak
				lastCompletedDate: today,
				updatedAt: new Date(),
			})
			.where(eq(streak.id, userStreak.id));

		// Record the transaction
		await tx.insert(streakTokenTransaction).values({
			userId: user.id,
			type: "used",
			amount: -1,
			reason: transactionReason,
			balanceAfter: newBalance,
		});
	});

	return c.json({
		success: true,
		message: "Freeze token used successfully",
		streak: {
			current: userStreak.currentStreak,
			protected: true,
			lastCompletedDate: today,
		},
		tokens: {
			used: 1,
			remaining: newBalance,
			isPremium: features.streakProtection,
		},
	});
}
