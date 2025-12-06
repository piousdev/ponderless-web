import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, module, moduleProgress } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import type { BillingVariables } from "../../middleware/billing";

type IntegrationContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/integration/available - List integration exercises user has unlocked.
 * Shows which integration exercises the user can access based on module progress.
 */
export async function getAvailableIntegrations(c: IntegrationContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get user's module progress
	const userProgress = await db
		.select({
			moduleId: moduleProgress.moduleId,
			currentLevel: moduleProgress.currentLevel,
			moduleSlug: module.slug,
			moduleName: module.name,
		})
		.from(moduleProgress)
		.innerJoin(module, eq(moduleProgress.moduleId, module.id))
		.where(eq(moduleProgress.userId, user.id));

	// Consider a module "completed" for integration purposes if level >= 3
	const qualifiedModules = userProgress.filter((p) => p.currentLevel >= 3);
	const qualifiedSlugs = qualifiedModules.map((p) => p.moduleSlug);

	// Get all integration exercises
	const integrationExercises = await db
		.select({
			id: exercise.id,
			title: exercise.title,
			slug: exercise.slug,
			description: exercise.description,
			exerciseType: exercise.exerciseType,
			level: exercise.level,
			difficulty: exercise.difficulty,
			points: exercise.points,
			estimatedDurationSeconds: exercise.estimatedDurationSeconds,
			requiredModules: exercise.requiredModules,
			completionCount: exercise.completionCount,
			averageScore: exercise.averageScore,
			moduleId: module.id,
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(exercise)
		.innerJoin(module, eq(exercise.moduleId, module.id))
		.where(and(eq(exercise.active, true), eq(exercise.isIntegrationExercise, true)))
		.orderBy(exercise.level, exercise.title);

	// Categorize exercises by availability
	const available: typeof integrationExercises = [];
	const locked: ((typeof integrationExercises)[number] & { missingModules: string[] })[] = [];

	for (const ex of integrationExercises) {
		const required = (ex.requiredModules as string[]) || [];
		const missingModules = required.filter((slug) => !qualifiedSlugs.includes(slug));

		if (missingModules.length === 0) {
			available.push(ex);
		} else {
			locked.push({
				...ex,
				missingModules,
			});
		}
	}

	// Transform response
	const transformExercise = (ex: (typeof integrationExercises)[number]) => ({
		id: ex.id,
		title: ex.title,
		slug: ex.slug,
		description: ex.description,
		exerciseType: ex.exerciseType,
		level: ex.level,
		difficulty: ex.difficulty,
		points: ex.points,
		estimatedDurationSeconds: ex.estimatedDurationSeconds,
		requiredModules: ex.requiredModules,
		completionCount: ex.completionCount,
		averageScore: ex.averageScore,
		module: {
			id: ex.moduleId,
			name: ex.moduleName,
			slug: ex.moduleSlug,
		},
	});

	return c.json({
		success: true,
		progress: {
			qualifiedModules: qualifiedModules.map((m) => ({
				slug: m.moduleSlug,
				name: m.moduleName,
				level: m.currentLevel,
			})),
			totalQualified: qualifiedModules.length,
			requirementNote: "Complete modules to level 3+ to unlock integration exercises",
		},
		available: available.map(transformExercise),
		locked: locked.map((ex) => ({
			...transformExercise(ex),
			missingModules: ex.missingModules,
		})),
		summary: {
			availableCount: available.length,
			lockedCount: locked.length,
			totalCount: integrationExercises.length,
		},
	});
}
