import { eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exerciseAttempt, module, moduleProgress } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";

type StatsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/stats/modules - Get per-module statistics
 *
 * Returns statistics for each module the user has interacted with.
 */
export async function getModuleStats(c: StatsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get module progress with attempt statistics
	const moduleStats = await db
		.select({
			// Module info
			moduleId: module.id,
			moduleName: module.name,
			moduleSlug: module.slug,
			pipelinePhase: module.pipelinePhase,
			totalExercises: module.totalExercises,
			// Progress info
			currentLevel: moduleProgress.currentLevel,
			levelProgress: moduleProgress.levelProgress,
			exercisesCompleted: moduleProgress.exercisesCompleted,
			totalDurationSeconds: moduleProgress.totalDurationSeconds,
			status: moduleProgress.status,
			averageScorePercentage: moduleProgress.averageScorePercentage,
			milestonesReached: moduleProgress.milestonesReached,
			startedAt: moduleProgress.startedAt,
			lastActivityAt: moduleProgress.lastActivityAt,
		})
		.from(moduleProgress)
		.innerJoin(module, eq(moduleProgress.moduleId, module.id))
		.where(eq(moduleProgress.userId, user.id))
		.orderBy(module.displayOrder);

	// Get attempt-level stats per module
	const attemptStats = await db
		.select({
			moduleId: exerciseAttempt.moduleId,
			totalAttempts: sql<number>`cast(count(*) as int)`,
			completedAttempts: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'completed') as int)`,
			skippedAttempts: sql<number>`cast(count(*) filter (where ${exerciseAttempt.status} = 'skipped') as int)`,
			averageScore: sql<number>`cast(coalesce(avg(${exerciseAttempt.score}), 0) as float)`,
			bestScore: sql<number>`cast(coalesce(max(${exerciseAttempt.score}), 0) as int)`,
			totalTimeSeconds: sql<number>`cast(coalesce(sum(${exerciseAttempt.durationSeconds}), 0) as int)`,
			uniqueExercises: sql<number>`cast(count(distinct ${exerciseAttempt.exerciseId}) as int)`,
			firstAttempt: sql<string>`min(${exerciseAttempt.createdAt})`,
			lastAttempt: sql<string>`max(${exerciseAttempt.completedAt})`,
		})
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.userId, user.id))
		.groupBy(exerciseAttempt.moduleId);

	// Create a map for quick lookup
	const attemptStatsMap = new Map<string, (typeof attemptStats)[0]>();
	for (const stat of attemptStats) {
		attemptStatsMap.set(stat.moduleId, stat);
	}

	// Combine data
	const modulesData = moduleStats.map((m) => {
		const attempts = attemptStatsMap.get(m.moduleId);
		const completionPercentage =
			m.totalExercises > 0 ? Math.round(((m.exercisesCompleted ?? 0) / m.totalExercises) * 100) : 0;

		return {
			module: {
				id: m.moduleId,
				name: m.moduleName,
				slug: m.moduleSlug,
				pipelinePhase: m.pipelinePhase,
				totalExercises: m.totalExercises,
			},
			progress: {
				currentLevel: m.currentLevel ?? 0,
				levelProgress: m.levelProgress ?? 0,
				exercisesCompleted: m.exercisesCompleted ?? 0,
				status: m.status ?? "not_started",
				completionPercentage,
				milestonesReached: m.milestonesReached ?? {},
				startedAt: m.startedAt,
				lastActivityAt: m.lastActivityAt,
			},
			stats: {
				totalAttempts: attempts?.totalAttempts ?? 0,
				completedAttempts: attempts?.completedAttempts ?? 0,
				skippedAttempts: attempts?.skippedAttempts ?? 0,
				uniqueExercises: attempts?.uniqueExercises ?? 0,
				averageScore: Math.round((attempts?.averageScore ?? 0) * 100) / 100,
				bestScore: attempts?.bestScore ?? 0,
				totalTimeSeconds: attempts?.totalTimeSeconds ?? 0,
				totalTimeMinutes: Math.round((attempts?.totalTimeSeconds ?? 0) / 60),
				averageTimePerExercise:
					(attempts?.completedAttempts ?? 0) > 0
						? Math.round((attempts?.totalTimeSeconds ?? 0) / (attempts?.completedAttempts ?? 1))
						: 0,
				firstAttempt: attempts?.firstAttempt ?? null,
				lastAttempt: attempts?.lastAttempt ?? null,
			},
		};
	});

	// Calculate aggregate summary
	const totalModulesStarted = modulesData.filter((m) => m.progress.status !== "not_started").length;
	const totalModulesCompleted = modulesData.filter((m) => m.progress.status === "completed").length;
	const totalExercisesCompleted = modulesData.reduce(
		(sum, m) => sum + m.progress.exercisesCompleted,
		0
	);
	const totalTimeSeconds = modulesData.reduce((sum, m) => sum + m.stats.totalTimeSeconds, 0);

	// Find best and worst performing modules
	const modulesWithScores = modulesData.filter((m) => m.stats.completedAttempts > 0);
	const bestPerformingModule =
		modulesWithScores.length > 0
			? modulesWithScores.reduce((best, m) =>
					m.stats.averageScore > (best?.stats.averageScore ?? 0) ? m : best
				)
			: null;
	const needsImprovementModule =
		modulesWithScores.length > 0
			? modulesWithScores.reduce((worst, m) =>
					m.stats.averageScore < (worst?.stats.averageScore ?? 100) ? m : worst
				)
			: null;

	return c.json({
		success: true,
		modules: modulesData,
		summary: {
			totalModulesStarted,
			totalModulesCompleted,
			totalExercisesCompleted,
			totalTimeSeconds,
			totalTimeMinutes: Math.round(totalTimeSeconds / 60),
			averageCompletionPercentage:
				modulesData.length > 0
					? Math.round(
							modulesData.reduce((sum, m) => sum + m.progress.completionPercentage, 0) /
								modulesData.length
						)
					: 0,
		},
		insights: {
			bestPerforming: bestPerformingModule
				? {
						moduleName: bestPerformingModule.module.name,
						moduleSlug: bestPerformingModule.module.slug,
						averageScore: bestPerformingModule.stats.averageScore,
					}
				: null,
			needsImprovement:
				needsImprovementModule &&
				needsImprovementModule.module.slug !== bestPerformingModule?.module.slug
					? {
							moduleName: needsImprovementModule.module.name,
							moduleSlug: needsImprovementModule.module.slug,
							averageScore: needsImprovementModule.stats.averageScore,
						}
					: null,
		},
	});
}
