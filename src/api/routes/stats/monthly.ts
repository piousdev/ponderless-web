import { and, eq, gte, lte, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exerciseAttempt } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { MonthlyStatsQuerySchema } from "../../lib/validations/progress";

type StatsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/stats/monthly - Get monthly statistics with trends
 *
 * Query params:
 * - monthOffset: 0 = current month, 1 = last month, etc.
 */
export async function getMonthlyStats(c: StatsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = MonthlyStatsQuerySchema.safeParse(c.req.query());
	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { monthOffset } = parseResult.data;

	// Calculate month boundaries
	const now = new Date();
	const startOfMonth = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
	const endOfMonth = new Date(
		now.getFullYear(),
		now.getMonth() - monthOffset + 1,
		0,
		23,
		59,
		59,
		999
	);

	// Previous month for trend comparison
	const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - monthOffset - 1, 1);
	const endOfPrevMonth = new Date(
		now.getFullYear(),
		now.getMonth() - monthOffset,
		0,
		23,
		59,
		59,
		999
	);

	// Get current month stats
	const [currentMonthStats] = await db
		.select({
			exercisesCompleted: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'completed') as int)`,
			exercisesSkipped: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'skipped') as int)`,
			totalScore: sql<number>`cast(coalesce(sum(${exerciseAttempt.score}), 0) as int)`,
			averageScore: sql<number>`cast(coalesce(avg(${exerciseAttempt.score}), 0) as float)`,
			totalTimeSeconds: sql<number>`cast(coalesce(sum(${exerciseAttempt.durationSeconds}), 0) as int)`,
			uniqueExercises: sql<number>`cast(count(distinct ${exerciseAttempt.exerciseId}) as int)`,
			activeDays: sql<number>`cast(count(distinct date(${exerciseAttempt.completedAt})) as int)`,
		})
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, user.id),
				gte(exerciseAttempt.completedAt, startOfMonth),
				lte(exerciseAttempt.completedAt, endOfMonth),
				sql`${exerciseAttempt.completedAt} IS NOT NULL`
			)
		);

	// Get previous month stats for trend
	const [prevMonthStats] = await db
		.select({
			exercisesCompleted: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'completed') as int)`,
			totalScore: sql<number>`cast(coalesce(sum(${exerciseAttempt.score}), 0) as int)`,
			averageScore: sql<number>`cast(coalesce(avg(${exerciseAttempt.score}), 0) as float)`,
			totalTimeSeconds: sql<number>`cast(coalesce(sum(${exerciseAttempt.durationSeconds}), 0) as int)`,
			activeDays: sql<number>`cast(count(distinct date(${exerciseAttempt.completedAt})) as int)`,
		})
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, user.id),
				gte(exerciseAttempt.completedAt, startOfPrevMonth),
				lte(exerciseAttempt.completedAt, endOfPrevMonth),
				sql`${exerciseAttempt.completedAt} IS NOT NULL`
			)
		);

	// Get weekly breakdown within the month
	const weeklyStats = await db
		.select({
			weekNumber: sql<number>`extract(week from ${exerciseAttempt.completedAt})`,
			exercisesCompleted: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'completed') as int)`,
			averageScore: sql<number>`cast(coalesce(avg(${exerciseAttempt.score}), 0) as float)`,
			totalTimeSeconds: sql<number>`cast(coalesce(sum(${exerciseAttempt.durationSeconds}), 0) as int)`,
		})
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, user.id),
				gte(exerciseAttempt.completedAt, startOfMonth),
				lte(exerciseAttempt.completedAt, endOfMonth),
				sql`${exerciseAttempt.completedAt} IS NOT NULL`
			)
		)
		.groupBy(sql`extract(week from ${exerciseAttempt.completedAt})`)
		.orderBy(sql`extract(week from ${exerciseAttempt.completedAt})`);

	// Calculate trends
	const calculateTrend = (
		current: number,
		previous: number
	): { change: number; direction: string } => {
		if (previous === 0) {
			return { change: current > 0 ? 100 : 0, direction: current > 0 ? "up" : "neutral" };
		}
		const change = ((current - previous) / previous) * 100;
		return {
			change: Math.round(change * 10) / 10,
			direction: change > 0 ? "up" : change < 0 ? "down" : "neutral",
		};
	};

	const daysInMonth = endOfMonth.getDate();
	const currentStats = currentMonthStats ?? {
		exercisesCompleted: 0,
		exercisesSkipped: 0,
		totalScore: 0,
		averageScore: 0,
		totalTimeSeconds: 0,
		uniqueExercises: 0,
		activeDays: 0,
	};
	const prevStats = prevMonthStats ?? {
		exercisesCompleted: 0,
		totalScore: 0,
		averageScore: 0,
		totalTimeSeconds: 0,
		activeDays: 0,
	};

	return c.json({
		success: true,
		month: {
			startDate: startOfMonth.toISOString().split("T")[0],
			endDate: endOfMonth.toISOString().split("T")[0],
			monthOffset,
			daysInMonth,
			monthName: startOfMonth.toLocaleString("default", { month: "long", year: "numeric" }),
		},
		summary: {
			exercisesCompleted: currentStats.exercisesCompleted,
			exercisesSkipped: currentStats.exercisesSkipped,
			uniqueExercises: currentStats.uniqueExercises,
			totalTimeSeconds: currentStats.totalTimeSeconds,
			totalTimeMinutes: Math.round(currentStats.totalTimeSeconds / 60),
			totalTimeHours: Math.round((currentStats.totalTimeSeconds / 3600) * 10) / 10,
			averageScore: Math.round(currentStats.averageScore * 100) / 100,
			activeDays: currentStats.activeDays,
			consistencyRate: Math.round((currentStats.activeDays / daysInMonth) * 100),
		},
		trends: {
			exercises: calculateTrend(currentStats.exercisesCompleted, prevStats.exercisesCompleted),
			time: calculateTrend(currentStats.totalTimeSeconds, prevStats.totalTimeSeconds),
			score: calculateTrend(currentStats.averageScore, prevStats.averageScore),
			activeDays: calculateTrend(currentStats.activeDays, prevStats.activeDays),
		},
		weeklyBreakdown: weeklyStats.map((w) => ({
			weekNumber: w.weekNumber,
			exercisesCompleted: w.exercisesCompleted,
			averageScore: Math.round(w.averageScore * 100) / 100,
			totalTimeSeconds: w.totalTimeSeconds,
		})),
		previousMonth: {
			exercisesCompleted: prevStats.exercisesCompleted,
			averageScore: Math.round(prevStats.averageScore * 100) / 100,
			totalTimeSeconds: prevStats.totalTimeSeconds,
			activeDays: prevStats.activeDays,
		},
	});
}
