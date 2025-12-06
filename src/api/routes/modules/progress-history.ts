import { and, eq, gte, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exerciseAttempt, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ModuleSlugParamSchema } from "../../lib/validations/content";
import { ProgressHistoryQuerySchema } from "../../lib/validations/progress";
import type { BillingVariables } from "../../middleware/billing";

type ModulesContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/modules/:slug/progress/history - Get historical progress data for a module
 * Requires authentication.
 *
 * Returns daily aggregated stats for the specified number of days (default 30).
 */
export async function getModuleProgressHistory(c: ModulesContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const slugResult = ModuleSlugParamSchema.safeParse({ slug: c.req.param("slug") });
	if (!slugResult.success) {
		return c.json(
			{
				error: "Invalid slug",
				details: slugResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const queryResult = ProgressHistoryQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: queryResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { slug } = slugResult.data;
	const { days } = queryResult.data;

	// Find the module
	const [foundModule] = await db
		.select({
			id: module.id,
			name: module.name,
			slug: module.slug,
		})
		.from(module)
		.where(and(eq(module.slug, slug), eq(module.active, true)))
		.limit(1);

	if (!foundModule) {
		return c.json({ error: "Module not found" }, 404);
	}

	// Calculate date range
	const endDate = new Date();
	const startDate = new Date();
	startDate.setDate(startDate.getDate() - days);

	// Get daily aggregated stats
	const dailyStats = await db
		.select({
			date: sql<string>`date(${exerciseAttempt.completedAt})`,
			exercisesCompleted: sql<number>`cast(count(*) as int)`,
			totalScore: sql<number>`cast(coalesce(sum(${exerciseAttempt.score}), 0) as int)`,
			averageScore: sql<number>`cast(coalesce(avg(${exerciseAttempt.score}), 0) as float)`,
			totalDurationSeconds: sql<number>`cast(coalesce(sum(${exerciseAttempt.durationSeconds}), 0) as int)`,
			completedCount: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'completed') as int)`,
			skippedCount: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'skipped') as int)`,
		})
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, user.id),
				eq(exerciseAttempt.moduleId, foundModule.id),
				gte(exerciseAttempt.completedAt, startDate),
				sql`${exerciseAttempt.completedAt} IS NOT NULL`
			)
		)
		.groupBy(sql`date(${exerciseAttempt.completedAt})`)
		.orderBy(sql`date(${exerciseAttempt.completedAt})`);

	// Fill in missing dates with zeros
	const historyMap = new Map<string, (typeof dailyStats)[0]>();
	for (const stat of dailyStats) {
		if (stat.date) {
			historyMap.set(stat.date, stat);
		}
	}

	const history: Array<{
		date: string;
		exercisesCompleted: number;
		totalScore: number;
		averageScore: number;
		totalDurationSeconds: number;
		completedCount: number;
		skippedCount: number;
	}> = [];

	const currentDate = new Date(startDate);
	while (currentDate <= endDate) {
		const dateStr = currentDate.toISOString().split("T")[0] as string;
		const stat = historyMap.get(dateStr);

		history.push({
			date: dateStr,
			exercisesCompleted: stat?.exercisesCompleted ?? 0,
			totalScore: stat?.totalScore ?? 0,
			averageScore: stat?.averageScore ?? 0,
			totalDurationSeconds: stat?.totalDurationSeconds ?? 0,
			completedCount: stat?.completedCount ?? 0,
			skippedCount: stat?.skippedCount ?? 0,
		});

		currentDate.setDate(currentDate.getDate() + 1);
	}

	// Calculate summary
	const totalExercises = history.reduce((sum, h) => sum + h.exercisesCompleted, 0);
	const totalTime = history.reduce((sum, h) => sum + h.totalDurationSeconds, 0);
	const activeDays = history.filter((h) => h.exercisesCompleted > 0).length;
	const overallAvgScore =
		totalExercises > 0 ? history.reduce((sum, h) => sum + h.totalScore, 0) / totalExercises : 0;

	return c.json({
		success: true,
		module: {
			id: foundModule.id,
			name: foundModule.name,
			slug: foundModule.slug,
		},
		period: {
			startDate: startDate.toISOString().split("T")[0],
			endDate: endDate.toISOString().split("T")[0],
			days,
		},
		history,
		summary: {
			totalExercisesCompleted: totalExercises,
			totalTimeSeconds: totalTime,
			activeDays,
			averageScore: Math.round(overallAvgScore * 100) / 100,
			averageExercisesPerActiveDay:
				activeDays > 0 ? Math.round((totalExercises / activeDays) * 10) / 10 : 0,
		},
	});
}
