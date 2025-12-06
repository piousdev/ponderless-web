import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { module, moduleProgress } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ModuleSlugParamSchema } from "../../lib/validations/content";
import type { BillingVariables } from "../../middleware/billing";

type ModulesContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/modules/:slug/progress - Get user's progress in a specific module.
 * Requires authentication.
 */
export async function getModuleProgress(c: ModulesContext): Promise<Response> {
	const parseResult = ModuleSlugParamSchema.safeParse({ slug: c.req.param("slug") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid slug",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { slug } = parseResult.data;
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Find the module
	const [foundModule] = await db
		.select({
			id: module.id,
			name: module.name,
			slug: module.slug,
			totalExercises: module.totalExercises,
		})
		.from(module)
		.where(and(eq(module.slug, slug), eq(module.active, true)))
		.limit(1);

	if (!foundModule) {
		return c.json({ error: "Module not found" }, 404);
	}

	// Get user's progress
	const [progress] = await db
		.select({
			id: moduleProgress.id,
			currentLevel: moduleProgress.currentLevel,
			levelProgress: moduleProgress.levelProgress,
			exercisesCompleted: moduleProgress.exercisesCompleted,
			exercisesAvailable: moduleProgress.exercisesAvailable,
			totalScore: moduleProgress.totalScore,
			maxPossibleScore: moduleProgress.maxPossibleScore,
			averageScorePercentage: moduleProgress.averageScorePercentage,
			totalDurationSeconds: moduleProgress.totalDurationSeconds,
			status: moduleProgress.status,
			milestonesReached: moduleProgress.milestonesReached,
			startedAt: moduleProgress.startedAt,
			lastActivityAt: moduleProgress.lastActivityAt,
			createdAt: moduleProgress.createdAt,
			updatedAt: moduleProgress.updatedAt,
		})
		.from(moduleProgress)
		.where(and(eq(moduleProgress.userId, user.id), eq(moduleProgress.moduleId, foundModule.id)))
		.limit(1);

	// Return default progress if not started
	const userProgress = progress ?? {
		id: null,
		currentLevel: 0,
		levelProgress: 0,
		exercisesCompleted: 0,
		exercisesAvailable: foundModule.totalExercises,
		totalScore: 0,
		maxPossibleScore: 0,
		averageScorePercentage: null,
		totalDurationSeconds: 0,
		status: "not_started",
		milestonesReached: {},
		startedAt: null,
		lastActivityAt: null,
		createdAt: null,
		updatedAt: null,
	};

	// Calculate completion percentage
	const completionPercentage =
		foundModule.totalExercises > 0
			? Math.round((userProgress.exercisesCompleted / foundModule.totalExercises) * 100)
			: 0;

	return c.json({
		success: true,
		module: {
			id: foundModule.id,
			name: foundModule.name,
			slug: foundModule.slug,
			totalExercises: foundModule.totalExercises,
		},
		progress: {
			...userProgress,
			completionPercentage,
		},
	});
}
