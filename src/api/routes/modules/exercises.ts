import { and, count, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ContentPaginationSchema, ModuleSlugParamSchema } from "../../lib/validations/content";
import type { BillingVariables } from "../../middleware/billing";

type ModulesContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/modules/:slug/exercises - List exercises for a module.
 * Returns exercises sorted by level and difficulty.
 */
export async function getModuleExercises(c: ModulesContext): Promise<Response> {
	const slugParseResult = ModuleSlugParamSchema.safeParse({ slug: c.req.param("slug") });

	if (!slugParseResult.success) {
		return c.json(
			{
				error: "Invalid slug",
				details: slugParseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const queryParseResult = ContentPaginationSchema.safeParse(c.req.query());

	if (!queryParseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: queryParseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { slug } = slugParseResult.data;
	const { page, limit } = queryParseResult.data;
	const offset = (page - 1) * limit;

	// First, find the module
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

	// Get total count for pagination
	const [countResult] = await db
		.select({ count: count() })
		.from(exercise)
		.where(and(eq(exercise.moduleId, foundModule.id), eq(exercise.active, true)));

	const totalCount = countResult?.count ?? 0;

	// Get exercises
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
			isIntegrationExercise: exercise.isIntegrationExercise,
			completionCount: exercise.completionCount,
			averageScore: exercise.averageScore,
			averageDurationSeconds: exercise.averageDurationSeconds,
		})
		.from(exercise)
		.where(and(eq(exercise.moduleId, foundModule.id), eq(exercise.active, true)))
		.orderBy(exercise.level, exercise.difficultyScore)
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		module: {
			id: foundModule.id,
			name: foundModule.name,
			slug: foundModule.slug,
		},
		exercises,
		pagination: {
			page,
			limit,
			total: totalCount,
			totalPages: Math.ceil(totalCount / limit),
		},
	});
}
