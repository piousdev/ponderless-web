import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyActivity, plan, streak, subscription } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";

type ActivityContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/activity/current - Get today's activity
 *
 * Returns:
 * - Today's exercise count and time
 * - Daily limits based on subscription plan
 * - Streak information
 */
export async function getCurrentActivity(c: ActivityContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const today = new Date().toISOString().split("T")[0] as string;

	// Get today's activity
	const [activity] = await db
		.select({
			id: dailyActivity.id,
			uniqueExercisesCompleted: dailyActivity.uniqueExercisesCompleted,
			repetitionsUsed: dailyActivity.repetitionsUsed,
			completedExerciseIds: dailyActivity.completedExerciseIds,
			dailyFeaturedCompleted: dailyActivity.dailyFeaturedCompleted,
			dailyFeaturedCompletedAt: dailyActivity.dailyFeaturedCompletedAt,
			streakTokenEarned: dailyActivity.streakTokenEarned,
			totalTimeSeconds: dailyActivity.totalTimeSeconds,
			createdAt: dailyActivity.createdAt,
			updatedAt: dailyActivity.updatedAt,
		})
		.from(dailyActivity)
		.where(and(eq(dailyActivity.userId, user.id), eq(dailyActivity.activityDate, today)))
		.limit(1);

	// Get user's subscription and plan features
	const [userSubscription] = await db
		.select({
			planName: plan.name,
			features: plan.features,
		})
		.from(subscription)
		.innerJoin(plan, eq(subscription.planId, plan.id))
		.where(and(eq(subscription.userId, user.id), eq(subscription.status, "active")))
		.limit(1);

	// Get current streak
	const [currentStreak] = await db
		.select({
			currentStreak: streak.currentStreak,
			longestStreak: streak.longestStreak,
			lastCompletedDate: streak.lastCompletedDate,
		})
		.from(streak)
		.where(eq(streak.userId, user.id))
		.limit(1);

	// Default values for activity if not found
	const todayActivity = activity ?? {
		id: null,
		uniqueExercisesCompleted: 0,
		repetitionsUsed: 0,
		completedExerciseIds: [],
		dailyFeaturedCompleted: false,
		dailyFeaturedCompletedAt: null,
		streakTokenEarned: false,
		totalTimeSeconds: 0,
		createdAt: null,
		updatedAt: null,
	};

	// Default plan limits (Starter plan)
	// Features is JSONB: { dailyExerciseLimit, dailyRepetitionLimit, ... }
	const features = userSubscription?.features as {
		dailyExerciseLimit?: number;
		dailyRepetitionLimit?: number;
	} | null;
	const limits = {
		dailyExerciseLimit: features?.dailyExerciseLimit ?? 5,
		repetitionsPerExercise: features?.dailyRepetitionLimit ?? 1,
		planName: userSubscription?.planName ?? "Starter",
	};

	// Calculate remaining
	const exercisesRemaining = Math.max(
		0,
		limits.dailyExerciseLimit - todayActivity.uniqueExercisesCompleted
	);

	return c.json({
		success: true,
		date: today,
		activity: {
			...todayActivity,
			exercisesRemaining,
		},
		limits: {
			dailyExerciseLimit: limits.dailyExerciseLimit,
			repetitionsPerExercise: limits.repetitionsPerExercise,
			planName: limits.planName,
		},
		streak: currentStreak ?? {
			currentStreak: 0,
			longestStreak: 0,
			lastCompletedDate: null,
		},
	});
}
