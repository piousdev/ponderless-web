import { and, eq, gte, lte, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exerciseAttempt } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { WeeklyStatsQuerySchema } from "../../lib/validations/progress";

type StatsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/stats/weekly - Get weekly statistics
 *
 * Query params:
 * - weekOffset: 0 = current week, 1 = last week, etc.
 */
export async function getWeeklyStats(c: StatsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = WeeklyStatsQuerySchema.safeParse(c.req.query());
	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { weekOffset } = parseResult.data;

	// Calculate week boundaries (Sunday to Saturday)
	const now = new Date();
	const currentDayOfWeek = now.getDay(); // 0 = Sunday

	// Start of current week (Sunday)
	const startOfCurrentWeek = new Date(now);
	startOfCurrentWeek.setDate(now.getDate() - currentDayOfWeek - weekOffset * 7);
	startOfCurrentWeek.setHours(0, 0, 0, 0);

	// End of current week (Saturday 23:59:59)
	const endOfCurrentWeek = new Date(startOfCurrentWeek);
	endOfCurrentWeek.setDate(startOfCurrentWeek.getDate() + 6);
	endOfCurrentWeek.setHours(23, 59, 59, 999);

	// Get daily breakdown
	const dailyStats = await db
		.select({
			date: sql<string>`date(${exerciseAttempt.completedAt})`,
			dayOfWeek: sql<number>`extract(dow from ${exerciseAttempt.completedAt})`,
			exercisesCompleted: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'completed') as int)`,
			exercisesSkipped: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'skipped') as int)`,
			totalScore: sql<number>`cast(coalesce(sum(${exerciseAttempt.score}), 0) as int)`,
			averageScore: sql<number>`cast(coalesce(avg(${exerciseAttempt.score}), 0) as float)`,
			totalTimeSeconds: sql<number>`cast(coalesce(sum(${exerciseAttempt.durationSeconds}), 0) as int)`,
		})
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, user.id),
				gte(exerciseAttempt.completedAt, startOfCurrentWeek),
				lte(exerciseAttempt.completedAt, endOfCurrentWeek),
				sql`${exerciseAttempt.completedAt} IS NOT NULL`
			)
		)
		.groupBy(sql`date(${exerciseAttempt.completedAt})`)
		.orderBy(sql`date(${exerciseAttempt.completedAt})`);

	// Create full week array (7 days)
	const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
	const weekData: Array<{
		date: string;
		dayOfWeek: number;
		dayName: string;
		exercisesCompleted: number;
		exercisesSkipped: number;
		totalScore: number;
		averageScore: number;
		totalTimeSeconds: number;
	}> = [];

	const statsMap = new Map<string, (typeof dailyStats)[0]>();
	for (const stat of dailyStats) {
		if (stat.date) {
			statsMap.set(stat.date, stat);
		}
	}

	for (let i = 0; i < 7; i++) {
		const date = new Date(startOfCurrentWeek);
		date.setDate(startOfCurrentWeek.getDate() + i);
		const dateStr = date.toISOString().split("T")[0] as string;
		const stat = statsMap.get(dateStr);

		weekData.push({
			date: dateStr,
			dayOfWeek: i,
			dayName: dayNames[i] as string,
			exercisesCompleted: stat?.exercisesCompleted ?? 0,
			exercisesSkipped: stat?.exercisesSkipped ?? 0,
			totalScore: stat?.totalScore ?? 0,
			averageScore: stat?.averageScore ?? 0,
			totalTimeSeconds: stat?.totalTimeSeconds ?? 0,
		});
	}

	// Calculate summary
	const totalExercises = weekData.reduce((sum, d) => sum + d.exercisesCompleted, 0);
	const totalTime = weekData.reduce((sum, d) => sum + d.totalTimeSeconds, 0);
	const activeDays = weekData.filter((d) => d.exercisesCompleted > 0).length;
	const totalScore = weekData.reduce((sum, d) => sum + d.totalScore, 0);

	return c.json({
		success: true,
		week: {
			startDate: startOfCurrentWeek.toISOString().split("T")[0],
			endDate: endOfCurrentWeek.toISOString().split("T")[0],
			weekOffset,
		},
		days: weekData,
		summary: {
			totalExercisesCompleted: totalExercises,
			totalTimeSeconds: totalTime,
			totalTimeMinutes: Math.round(totalTime / 60),
			activeDays,
			averageExercisesPerActiveDay:
				activeDays > 0 ? Math.round((totalExercises / activeDays) * 10) / 10 : 0,
			averageScore: totalExercises > 0 ? Math.round((totalScore / totalExercises) * 100) / 100 : 0,
			completionRate: Math.round((activeDays / 7) * 100),
		},
	});
}
