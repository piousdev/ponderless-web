import type { Context } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logger } from "../../lib/logger";
import { LearningProfileQuerySchema } from "../../lib/validations/adaptive";
import { getLearningProfile } from "../../services/adaptive/learning-profile.service";

type AdaptiveContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/adaptive/learning-profile - Get user's learning profile
 *
 * Query parameters:
 * - expand: Comma-separated list of sections to include (milestones, personalization, fsrsStats, recentActivity)
 *
 * Returns:
 * - Overall progress percentage
 * - Learning pace (accelerated/steady/building_foundation)
 * - Strengths (top 2 modules with confidence scores)
 * - Growth areas (bottom 2 modules with confidence scores)
 * - Current focus modules
 * - Personalization summary
 * - Optionally: milestones, FSRS stats, recent activity
 */
export async function getLearningProfileHandler(c: AdaptiveContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Parse query parameters
	const queryResult = LearningProfileQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: queryResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { expand } = queryResult.data;

	try {
		const profile = await getLearningProfile(user.id, expand);

		return c.json({
			success: true,
			profile,
		});
	} catch (error) {
		logger.error({ err: error }, "Error fetching learning profile");
		return c.json(
			{
				error: "Failed to fetch learning profile",
			},
			500
		);
	}
}
