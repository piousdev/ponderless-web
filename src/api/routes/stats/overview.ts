import { eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exerciseAttempt, moduleProgress, streak } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";

type StatsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/stats/overview - Get overall user statistics
 *
 * Returns:
 * - Total exercises completed
 * - Total time spent
 * - Average score
 * - Current and longest streak
 * - Module completion stats
 */
export async function getStatsOverview(c: StatsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get attempt statistics
	const [attemptStats] = await db
		.select({
			totalAttempts: sql<number>`cast(count(*) as int)`,
			completedAttempts: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'completed') as int)`,
			skippedAttempts: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'skipped') as int)`,
			totalTimeSeconds: sql<number>`cast(coalesce(sum(${exerciseAttempt.durationSeconds}), 0) as int)`,
			totalScore: sql<number>`cast(coalesce(sum(${exerciseAttempt.score}), 0) as int)`,
			averageScore: sql<number>`cast(coalesce(avg(${exerciseAttempt.score}), 0) as float)`,
			totalPointsEarned: sql<number>`cast(coalesce(sum(${exerciseAttempt.pointsEarned}), 0) as int)`,
			uniqueExercises: sql<number>`cast(count(distinct ${exerciseAttempt.exerciseId}) as int)`,
		})
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.userId, user.id));

	// Get module statistics
	const [moduleStats] = await db
		.select({
			totalStarted: sql<number>`cast(count(*) filter (where ${moduleProgress.status} != 'not_started') as int)`,
			totalCompleted: sql<number>`cast(count(*) filter (where ${moduleProgress.status} = 'completed') as int)`,
			inProgress: sql<number>`cast(count(*) filter (where ${moduleProgress.status} = 'in_progress') as int)`,
			totalModuleTime: sql<number>`cast(coalesce(sum(${moduleProgress.totalDurationSeconds}), 0) as int)`,
		})
		.from(moduleProgress)
		.where(eq(moduleProgress.userId, user.id));

	// Get streak info
	const [currentStreak] = await db
		.select({
			currentStreak: streak.currentStreak,
			longestStreak: streak.longestStreak,
			totalDaysCompleted: streak.totalDaysCompleted,
			lastCompletedDate: streak.lastCompletedDate,
		})
		.from(streak)
		.where(eq(streak.userId, user.id))
		.limit(1);

	// Get first and last activity dates
	const [dateRange] = await db
		.select({
			firstActivity: sql<string>`min(${exerciseAttempt.createdAt})`,
			lastActivity: sql<string>`max(${exerciseAttempt.completedAt})`,
		})
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.userId, user.id));

	// Calculate days since first activity
	const firstActivityDate = dateRange?.firstActivity ? new Date(dateRange.firstActivity) : null;
	const daysSinceStart = firstActivityDate
		? Math.floor((Date.now() - firstActivityDate.getTime()) / (1000 * 60 * 60 * 24))
		: 0;

	return c.json({
		success: true,
		overview: {
			exercises: {
				totalCompleted: attemptStats?.completedAttempts ?? 0,
				totalSkipped: attemptStats?.skippedAttempts ?? 0,
				totalAttempts: attemptStats?.totalAttempts ?? 0,
				uniqueExercises: attemptStats?.uniqueExercises ?? 0,
				averageScore: Math.round((attemptStats?.averageScore ?? 0) * 100) / 100,
				totalPointsEarned: attemptStats?.totalPointsEarned ?? 0,
			},
			time: {
				totalSeconds: attemptStats?.totalTimeSeconds ?? 0,
				totalMinutes: Math.round((attemptStats?.totalTimeSeconds ?? 0) / 60),
				totalHours: Math.round(((attemptStats?.totalTimeSeconds ?? 0) / 3600) * 10) / 10,
				averagePerExercise:
					(attemptStats?.completedAttempts ?? 0) > 0
						? Math.round(
								(attemptStats?.totalTimeSeconds ?? 0) / (attemptStats?.completedAttempts ?? 1)
							)
						: 0,
			},
			modules: {
				started: moduleStats?.totalStarted ?? 0,
				completed: moduleStats?.totalCompleted ?? 0,
				inProgress: moduleStats?.inProgress ?? 0,
			},
			streak: {
				current: currentStreak?.currentStreak ?? 0,
				longest: currentStreak?.longestStreak ?? 0,
				totalDays: currentStreak?.totalDaysCompleted ?? 0,
				lastCompletedDate: currentStreak?.lastCompletedDate ?? null,
			},
			journey: {
				daysSinceStart,
				firstActivityDate: dateRange?.firstActivity ?? null,
				lastActivityDate: dateRange?.lastActivity ?? null,
			},
		},
	});
}
