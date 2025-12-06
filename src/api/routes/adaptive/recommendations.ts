import type { Context } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logger } from "../../lib/logger";
import {
	RecommendExercisesQuerySchema,
	RecommendModulesQuerySchema,
} from "../../lib/validations/adaptive";
import {
	getExerciseRecommendations,
	getModuleRecommendations,
} from "../../services/adaptive/recommendation.service";

type AdaptiveContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/adaptive/recommendations/exercises - Get recommended exercises
 *
 * Query parameters:
 * - limit: Number of recommendations (default 10, max 50)
 * - moduleSlug: Filter to specific module
 * - includeDue: Include FSRS due exercises (default true)
 * - includeNew: Include new/untried exercises (default true)
 *
 * Returns:
 * - Array of exercise recommendations with:
 *   - Exercise details (id, slug, title, difficulty, level)
 *   - Module info (id, slug, name)
 *   - Reason (due_for_review, zpd_match, growth_area, new_content, recommended)
 *   - Priority score
 *   - Due date and overdue days (for review items)
 */
export async function getExerciseRecommendationsHandler(c: AdaptiveContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Parse query parameters
	const queryResult = RecommendExercisesQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: queryResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { limit, moduleSlug, includeDue, includeNew } = queryResult.data;

	try {
		const recommendations = await getExerciseRecommendations({
			userId: user.id,
			limit,
			moduleSlug,
			includeDue,
			includeNew,
		});

		return c.json({
			success: true,
			recommendations,
			meta: {
				total: recommendations.length,
				limit,
				filters: {
					moduleSlug: moduleSlug ?? null,
					includeDue,
					includeNew,
				},
			},
		});
	} catch (error) {
		logger.error({ err: error }, "Error fetching exercise recommendations");
		return c.json(
			{
				error: "Failed to fetch exercise recommendations",
			},
			500
		);
	}
}

/**
 * GET /api/adaptive/recommendations/modules - Get recommended modules to focus on
 *
 * Query parameters:
 * - limit: Number of recommendations (default 5, max 10)
 *
 * Returns:
 * - Array of module recommendations with:
 *   - Module details (id, slug, name)
 *   - Reason (growth_area, continue_progress, review_needed, new_module)
 *   - Score (if available)
 *   - Exercises due count
 *   - Exercises available count
 *   - Estimated time
 *   - Gap analysis text
 */
export async function getModuleRecommendationsHandler(c: AdaptiveContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Parse query parameters
	const queryResult = RecommendModulesQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: queryResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { limit } = queryResult.data;

	try {
		const recommendations = await getModuleRecommendations({
			userId: user.id,
			limit,
		});

		return c.json({
			success: true,
			recommendations,
			meta: {
				total: recommendations.length,
				limit,
			},
		});
	} catch (error) {
		logger.error({ err: error }, "Error fetching module recommendations");
		return c.json(
			{
				error: "Failed to fetch module recommendations",
			},
			500
		);
	}
}
