import { and, count, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, exerciseAttempt, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ExerciseIdParamSchema, ListExercisesQuerySchema } from "../../lib/validations/content";
import { type BillingVariables, getEffectiveFeatures } from "../../middleware/billing";

type ExercisesContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/exercises - List exercises with filtering and pagination.
 */
export async function listExercises(c: ExercisesContext): Promise<Response> {
	const parseResult = ListExercisesQuerySchema.safeParse(c.req.query());

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit, moduleId, moduleSlug, level, difficulty, type } = parseResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [eq(exercise.active, true)];

	// Filter by module (ID or slug)
	let resolvedModuleId = moduleId;
	if (moduleSlug && !moduleId) {
		const [foundModule] = await db
			.select({ id: module.id })
			.from(module)
			.where(and(eq(module.slug, moduleSlug), eq(module.active, true)))
			.limit(1);

		if (!foundModule) {
			return c.json({ error: "Module not found" }, 404);
		}
		resolvedModuleId = foundModule.id;
	}

	if (resolvedModuleId) {
		conditions.push(eq(exercise.moduleId, resolvedModuleId));
	}

	if (level) {
		conditions.push(eq(exercise.level, level));
	}

	if (difficulty) {
		conditions.push(eq(exercise.difficulty, difficulty));
	}

	if (type) {
		conditions.push(eq(exercise.exerciseType, type));
	}

	// Exclude integration exercises from regular listing (they have their own endpoint)
	conditions.push(eq(exercise.isIntegrationExercise, false));

	// Get total count
	const [countResult] = await db
		.select({ count: count() })
		.from(exercise)
		.where(and(...conditions));

	const totalCount = countResult?.count ?? 0;

	// Get exercises with module info
	const exercises = await db
		.select({
			id: exercise.id,
			title: exercise.title,
			slug: exercise.slug,
			description: exercise.description,
			exerciseType: exercise.exerciseType,
			level: exercise.level,
			difficultyScore: exercise.difficultyScore,
			difficulty: exercise.difficulty,
			estimatedDurationSeconds: exercise.estimatedDurationSeconds,
			points: exercise.points,
			tags: exercise.tags,
			hasExtendedMode: exercise.hasExtendedMode,
			completionCount: exercise.completionCount,
			averageScore: exercise.averageScore,
			averageDurationSeconds: exercise.averageDurationSeconds,
			moduleId: exercise.moduleId,
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(exercise)
		.innerJoin(module, eq(exercise.moduleId, module.id))
		.where(and(...conditions))
		.orderBy(module.displayOrder, exercise.level, exercise.difficultyScore)
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		exercises: exercises.map((e) => ({
			...e,
			module: {
				id: e.moduleId,
				name: e.moduleName,
				slug: e.moduleSlug,
			},
			moduleId: undefined,
			moduleName: undefined,
			moduleSlug: undefined,
		})),
		pagination: {
			page,
			limit,
			total: totalCount,
			totalPages: Math.ceil(totalCount / limit),
		},
	});
}

/**
 * GET /api/exercises/:id - Get single exercise by ID.
 * Extended content is conditionally included based on subscription.
 */
export async function getExerciseById(c: ExercisesContext): Promise<Response> {
	const parseResult = ExerciseIdParamSchema.safeParse({ id: c.req.param("id") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid exercise ID",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = parseResult.data;
	const user = c.get("user");
	const features = getEffectiveFeatures(c);

	// Get exercise with module info
	const [foundExercise] = await db
		.select({
			id: exercise.id,
			title: exercise.title,
			slug: exercise.slug,
			description: exercise.description,
			instructions: exercise.instructions,
			instructionsShort: exercise.instructionsShort,
			exerciseType: exercise.exerciseType,
			content: exercise.content,
			level: exercise.level,
			difficultyScore: exercise.difficultyScore,
			difficulty: exercise.difficulty,
			estimatedDurationSeconds: exercise.estimatedDurationSeconds,
			points: exercise.points,
			scoringType: exercise.scoringType,
			scoringRubric: exercise.scoringRubric,
			aiEvaluationEnabled: exercise.aiEvaluationEnabled,
			tags: exercise.tags,
			biasTypes: exercise.biasTypes,
			sidebarTips: exercise.sidebarTips,
			glossaryTerms: exercise.glossaryTerms,
			hasExtendedMode: exercise.hasExtendedMode,
			extendedContent: exercise.extendedContent,
			isIntegrationExercise: exercise.isIntegrationExercise,
			requiredModules: exercise.requiredModules,
			completionCount: exercise.completionCount,
			averageScore: exercise.averageScore,
			averageDurationSeconds: exercise.averageDurationSeconds,
			active: exercise.active,
			moduleId: exercise.moduleId,
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(exercise)
		.innerJoin(module, eq(exercise.moduleId, module.id))
		.where(eq(exercise.id, id))
		.limit(1);

	if (!foundExercise) {
		return c.json({ error: "Exercise not found" }, 404);
	}

	if (!foundExercise.active) {
		return c.json({ error: "Exercise not found" }, 404);
	}

	// Get user's attempt history if authenticated
	let userAttempts = null;
	if (user) {
		const attempts = await db
			.select({
				id: exerciseAttempt.id,
				attemptNumber: exerciseAttempt.attemptNumber,
				score: exerciseAttempt.score,
				pointsEarned: exerciseAttempt.pointsEarned,
				status: exerciseAttempt.status,
				durationSeconds: exerciseAttempt.durationSeconds,
				completedAt: exerciseAttempt.completedAt,
			})
			.from(exerciseAttempt)
			.where(and(eq(exerciseAttempt.userId, user.id), eq(exerciseAttempt.exerciseId, id)))
			.orderBy(sql`${exerciseAttempt.attemptNumber} DESC`)
			.limit(5);

		const [bestAttempt] = await db
			.select({
				bestScore: sql<number>`MAX(${exerciseAttempt.score})`,
				totalAttempts: count(),
			})
			.from(exerciseAttempt)
			.where(
				and(
					eq(exerciseAttempt.userId, user.id),
					eq(exerciseAttempt.exerciseId, id),
					eq(exerciseAttempt.status, "completed")
				)
			);

		userAttempts = {
			recentAttempts: attempts,
			bestScore: bestAttempt?.bestScore ?? null,
			totalAttempts: bestAttempt?.totalAttempts ?? 0,
		};
	}

	// Only include extended content if user has premium subscription
	const canAccessExtended = features.extendedModeEnabled;

	return c.json({
		success: true,
		exercise: {
			id: foundExercise.id,
			title: foundExercise.title,
			slug: foundExercise.slug,
			description: foundExercise.description,
			instructions: foundExercise.instructions,
			instructionsShort: foundExercise.instructionsShort,
			exerciseType: foundExercise.exerciseType,
			content: foundExercise.content,
			level: foundExercise.level,
			difficultyScore: foundExercise.difficultyScore,
			difficulty: foundExercise.difficulty,
			estimatedDurationSeconds: foundExercise.estimatedDurationSeconds,
			points: foundExercise.points,
			scoringType: foundExercise.scoringType,
			scoringRubric: foundExercise.scoringRubric,
			aiEvaluationEnabled: foundExercise.aiEvaluationEnabled,
			tags: foundExercise.tags,
			biasTypes: foundExercise.biasTypes,
			sidebarTips: foundExercise.sidebarTips,
			glossaryTerms: foundExercise.glossaryTerms,
			hasExtendedMode: foundExercise.hasExtendedMode,
			extendedContent: canAccessExtended ? foundExercise.extendedContent : null,
			extendedContentLocked: foundExercise.hasExtendedMode && !canAccessExtended,
			isIntegrationExercise: foundExercise.isIntegrationExercise,
			requiredModules: foundExercise.requiredModules,
			completionCount: foundExercise.completionCount,
			averageScore: foundExercise.averageScore,
			averageDurationSeconds: foundExercise.averageDurationSeconds,
			module: {
				id: foundExercise.moduleId,
				name: foundExercise.moduleName,
				slug: foundExercise.moduleSlug,
			},
		},
		userAttempts,
	});
}
