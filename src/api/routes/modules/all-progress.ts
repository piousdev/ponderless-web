import { eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { module, moduleProgress } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import type { BillingVariables } from "../../middleware/billing";

type ModulesContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/modules/progress - Get user's progress across all modules
 * Requires authentication.
 */
export async function getAllModulesProgress(c: ModulesContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get all active modules with user's progress
	const modules = await db
		.select({
			id: module.id,
			name: module.name,
			slug: module.slug,
			description: module.description,
			pipelinePhase: module.pipelinePhase,
			totalExercises: module.totalExercises,
			estimatedDurationMinutes: module.estimatedDurationMinutes,
			// Progress fields (nullable for modules not started)
			progressId: moduleProgress.id,
			currentLevel: moduleProgress.currentLevel,
			levelProgress: moduleProgress.levelProgress,
			exercisesCompleted: moduleProgress.exercisesCompleted,
			totalScore: moduleProgress.totalScore,
			maxPossibleScore: moduleProgress.maxPossibleScore,
			averageScorePercentage: moduleProgress.averageScorePercentage,
			totalDurationSeconds: moduleProgress.totalDurationSeconds,
			status: moduleProgress.status,
			milestonesReached: moduleProgress.milestonesReached,
			startedAt: moduleProgress.startedAt,
			lastActivityAt: moduleProgress.lastActivityAt,
		})
		.from(module)
		.leftJoin(
			moduleProgress,
			sql`${moduleProgress.moduleId} = ${module.id} AND ${moduleProgress.userId} = ${user.id}`
		)
		.where(eq(module.active, true))
		.orderBy(module.displayOrder);

	// Calculate summary stats
	const totalModules = modules.length;
	const startedModules = modules.filter((m) => m.status && m.status !== "not_started").length;
	const completedModules = modules.filter((m) => m.status === "completed").length;
	const totalExercisesCompleted = modules.reduce((sum, m) => sum + (m.exercisesCompleted ?? 0), 0);
	const totalTimeSpentSeconds = modules.reduce((sum, m) => sum + (m.totalDurationSeconds ?? 0), 0);

	// Format response
	const formattedModules = modules.map((m) => {
		const completionPercentage =
			m.totalExercises > 0 ? Math.round(((m.exercisesCompleted ?? 0) / m.totalExercises) * 100) : 0;

		return {
			module: {
				id: m.id,
				name: m.name,
				slug: m.slug,
				description: m.description,
				pipelinePhase: m.pipelinePhase,
				totalExercises: m.totalExercises,
				estimatedDurationMinutes: m.estimatedDurationMinutes,
			},
			progress: m.progressId
				? {
						id: m.progressId,
						currentLevel: m.currentLevel,
						levelProgress: m.levelProgress,
						exercisesCompleted: m.exercisesCompleted,
						totalScore: m.totalScore,
						maxPossibleScore: m.maxPossibleScore,
						averageScorePercentage: m.averageScorePercentage,
						totalDurationSeconds: m.totalDurationSeconds,
						status: m.status,
						milestonesReached: m.milestonesReached,
						startedAt: m.startedAt,
						lastActivityAt: m.lastActivityAt,
						completionPercentage,
					}
				: {
						id: null,
						currentLevel: 0,
						levelProgress: 0,
						exercisesCompleted: 0,
						totalScore: 0,
						maxPossibleScore: 0,
						averageScorePercentage: null,
						totalDurationSeconds: 0,
						status: "not_started",
						milestonesReached: {},
						startedAt: null,
						lastActivityAt: null,
						completionPercentage: 0,
					},
		};
	});

	return c.json({
		success: true,
		modules: formattedModules,
		summary: {
			totalModules,
			startedModules,
			completedModules,
			totalExercisesCompleted,
			totalTimeSpentSeconds,
			overallCompletionPercentage:
				totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0,
		},
	});
}
