import { and, count, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, module, moduleProgress } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ListModulesQuerySchema, ModuleSlugParamSchema } from "../../lib/validations/content";
import { type BillingVariables, hasModuleAccess } from "../../middleware/billing";

type ModulesContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/modules - List all active modules with optional progress.
 * If authenticated, includes user's progress for each module.
 */
export async function listModules(c: ModulesContext): Promise<Response> {
	const parseResult = ListModulesQuerySchema.safeParse(c.req.query());

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit, phase } = parseResult.data;
	const offset = (page - 1) * limit;
	const user = c.get("user");

	// Build where conditions
	const conditions = [eq(module.active, true)];
	if (phase) {
		conditions.push(eq(module.pipelinePhase, phase));
	}

	// Get total count for pagination
	const [countResult] = await db
		.select({ count: count() })
		.from(module)
		.where(and(...conditions));

	const totalCount = countResult?.count ?? 0;

	// Get modules
	const modules = await db
		.select({
			id: module.id,
			name: module.name,
			slug: module.slug,
			description: module.description,
			shortDescription: module.shortDescription,
			icon: module.icon,
			color: module.color,
			pipelinePhase: module.pipelinePhase,
			learningObjectives: module.learningObjectives,
			estimatedDurationMinutes: module.estimatedDurationMinutes,
			totalExercises: module.totalExercises,
			displayOrder: module.displayOrder,
			requiresSubscription: module.requiresSubscription,
		})
		.from(module)
		.where(and(...conditions))
		.orderBy(module.displayOrder)
		.limit(limit)
		.offset(offset);

	// If authenticated, get user's progress for each module
	const progressByModule: Map<
		string,
		{ currentLevel: number; exercisesCompleted: number; status: string }
	> = new Map();

	if (user) {
		const moduleIds = modules.map((m) => m.id);
		if (moduleIds.length > 0) {
			const progress = await db
				.select({
					moduleId: moduleProgress.moduleId,
					currentLevel: moduleProgress.currentLevel,
					exercisesCompleted: moduleProgress.exercisesCompleted,
					status: moduleProgress.status,
				})
				.from(moduleProgress)
				.where(
					and(
						eq(moduleProgress.userId, user.id),
						sql`${moduleProgress.moduleId} IN (${sql.join(
							moduleIds.map((id) => sql`${id}`),
							sql`, `
						)})`
					)
				);

			for (const p of progress) {
				progressByModule.set(p.moduleId, {
					currentLevel: p.currentLevel,
					exercisesCompleted: p.exercisesCompleted,
					status: p.status,
				});
			}
		}
	}

	// Transform response with progress and access info
	const transformedModules = modules.map((m) => {
		const progress = progressByModule.get(m.id);
		const hasAccess = !m.requiresSubscription || hasModuleAccess(c, m.id);

		return {
			...m,
			hasAccess,
			progress: user
				? (progress ?? {
						currentLevel: 0,
						exercisesCompleted: 0,
						status: "not_started",
					})
				: null,
		};
	});

	return c.json({
		success: true,
		modules: transformedModules,
		pagination: {
			page,
			limit,
			total: totalCount,
			totalPages: Math.ceil(totalCount / limit),
		},
	});
}

/**
 * GET /api/modules/:slug - Get single module by slug.
 * If authenticated, includes user's progress.
 */
export async function getModuleBySlug(c: ModulesContext): Promise<Response> {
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

	// Get module with exercise count
	const [foundModule] = await db
		.select({
			id: module.id,
			name: module.name,
			slug: module.slug,
			description: module.description,
			shortDescription: module.shortDescription,
			icon: module.icon,
			color: module.color,
			pipelinePhase: module.pipelinePhase,
			learningObjectives: module.learningObjectives,
			relatedModules: module.relatedModules,
			estimatedDurationMinutes: module.estimatedDurationMinutes,
			totalExercises: module.totalExercises,
			displayOrder: module.displayOrder,
			requiresSubscription: module.requiresSubscription,
			active: module.active,
		})
		.from(module)
		.where(eq(module.slug, slug))
		.limit(1);

	if (!foundModule) {
		return c.json({ error: "Module not found" }, 404);
	}

	if (!foundModule.active) {
		return c.json({ error: "Module not found" }, 404);
	}

	// Get actual exercise count by level
	const exerciseCounts = await db
		.select({
			level: exercise.level,
			count: count(),
		})
		.from(exercise)
		.where(and(eq(exercise.moduleId, foundModule.id), eq(exercise.active, true)))
		.groupBy(exercise.level)
		.orderBy(exercise.level);

	// Get user's progress if authenticated
	let progress = null;
	if (user) {
		const [userProgress] = await db
			.select({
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
			})
			.from(moduleProgress)
			.where(and(eq(moduleProgress.userId, user.id), eq(moduleProgress.moduleId, foundModule.id)))
			.limit(1);

		progress = userProgress ?? {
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
		};
	}

	const hasAccess = !foundModule.requiresSubscription || hasModuleAccess(c, foundModule.id);

	return c.json({
		success: true,
		module: {
			...foundModule,
			active: undefined, // Don't expose internal flag
			hasAccess,
			exercisesByLevel: exerciseCounts.reduce(
				(acc, { level, count }) => {
					acc[level] = count;
					return acc;
				},
				{} as Record<number, number>
			),
		},
		progress,
	});
}
