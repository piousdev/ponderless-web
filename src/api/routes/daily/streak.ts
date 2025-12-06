import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { streak } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { type BillingVariables, getEffectiveFeatures } from "../../middleware/billing";

type DailyContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/daily/streak - Get user's streak information.
 */
export async function getStreak(c: DailyContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const features = getEffectiveFeatures(c);

	// Get user's streak
	const [userStreak] = await db
		.select({
			currentStreak: streak.currentStreak,
			streakStartDate: streak.streakStartDate,
			lastCompletedDate: streak.lastCompletedDate,
			longestStreak: streak.longestStreak,
			longestStreakStartDate: streak.longestStreakStartDate,
			longestStreakEndDate: streak.longestStreakEndDate,
			freezeTokensAvailable: streak.freezeTokensAvailable,
			freezeTokensEarnedTotal: streak.freezeTokensEarnedTotal,
			freezeTokensUsedTotal: streak.freezeTokensUsedTotal,
			lastFreezeUsedAt: streak.lastFreezeUsedAt,
			graceDaysRemaining: streak.graceDaysRemaining,
			graceDayUsedAt: streak.graceDayUsedAt,
			totalDaysCompleted: streak.totalDaysCompleted,
			updatedAt: streak.updatedAt,
		})
		.from(streak)
		.where(eq(streak.userId, user.id))
		.limit(1);

	// Return default values if no streak record exists
	const streakData = userStreak ?? {
		currentStreak: 0,
		streakStartDate: null,
		lastCompletedDate: null,
		longestStreak: 0,
		longestStreakStartDate: null,
		longestStreakEndDate: null,
		freezeTokensAvailable: 0,
		freezeTokensEarnedTotal: 0,
		freezeTokensUsedTotal: 0,
		lastFreezeUsedAt: null,
		graceDaysRemaining: 1,
		graceDayUsedAt: null,
		totalDaysCompleted: 0,
		updatedAt: null,
	};

	// Calculate streak status
	const today = new Date().toISOString().split("T")[0] as string;
	const lastCompleted = streakData.lastCompletedDate;

	let streakStatus: "active" | "at_risk" | "broken" = "active";

	if (!lastCompleted) {
		streakStatus = streakData.currentStreak === 0 ? "active" : "broken";
	} else {
		const lastCompletedDate = new Date(lastCompleted);
		const todayDate = new Date(today);
		const daysDiff = Math.floor(
			(todayDate.getTime() - lastCompletedDate.getTime()) / (1000 * 60 * 60 * 24)
		);

		if (daysDiff === 0) {
			// Completed today
			streakStatus = "active";
		} else if (daysDiff === 1) {
			// Yesterday - still active but need to complete today
			streakStatus = "at_risk";
		} else {
			// Missed more than 1 day
			streakStatus = "broken";
		}
	}

	// Check if streak protection is available (premium feature)
	const hasStreakProtection = features.streakProtection;

	return c.json({
		success: true,
		streak: {
			current: streakData.currentStreak,
			status: streakStatus,
			startDate: streakData.streakStartDate,
			lastCompletedDate: streakData.lastCompletedDate,
			longest: streakData.longestStreak,
			longestStartDate: streakData.longestStreakStartDate,
			longestEndDate: streakData.longestStreakEndDate,
			totalDaysCompleted: streakData.totalDaysCompleted,
		},
		protection: {
			hasStreakProtection,
			freezeTokensAvailable: hasStreakProtection ? streakData.freezeTokensAvailable : 0,
			freezeTokensEarnedTotal: streakData.freezeTokensEarnedTotal,
			freezeTokensUsedTotal: streakData.freezeTokensUsedTotal,
			lastFreezeUsedAt: streakData.lastFreezeUsedAt,
			graceDaysRemaining: streakData.graceDaysRemaining,
			graceDayUsedAt: streakData.graceDayUsedAt,
		},
		lastUpdated: streakData.updatedAt,
	});
}
