import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { achievement, userAchievement } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { AchievementIdParamSchema } from "../../lib/validations/achievements";

type AchievementsContext = Context<{ Variables: AuthVariables }>;

/**
 * POST /api/achievements/:id/claim - Claim an achievement reward
 *
 * Since auto-claim is enabled, this endpoint returns the current status
 * of the achievement. If earned, it confirms rewards were already applied.
 */
export async function claimAchievement(c: AchievementsContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate path param
	const paramResult = AchievementIdParamSchema.safeParse(c.req.param());
	if (!paramResult.success) {
		return c.json(
			{ error: "Invalid achievement ID", details: paramResult.error.flatten().fieldErrors },
			400
		);
	}

	const { id: achievementId } = paramResult.data;

	// Check if achievement exists and is active
	const [achievementData] = await db
		.select({
			id: achievement.id,
			name: achievement.name,
			slug: achievement.slug,
			points: achievement.points,
			freezeTokenReward: achievement.freezeTokenReward,
			active: achievement.active,
		})
		.from(achievement)
		.where(eq(achievement.id, achievementId))
		.limit(1);

	if (!achievementData) {
		return c.json({ error: "Achievement not found" }, 404);
	}

	if (!achievementData.active) {
		return c.json({ error: "Achievement is no longer active" }, 400);
	}

	// Check user's achievement progress
	const [userAchievementData] = await db
		.select({
			progress: userAchievement.progress,
			progressTarget: userAchievement.progressTarget,
			earnedAt: userAchievement.earnedAt,
		})
		.from(userAchievement)
		.where(
			and(eq(userAchievement.userId, user.id), eq(userAchievement.achievementId, achievementId))
		)
		.limit(1);

	// No progress record means user hasn't started this achievement
	if (!userAchievementData) {
		return c.json(
			{
				success: false,
				error: "No progress on this achievement",
				status: "not_started",
			},
			400
		);
	}

	// Check if already earned
	if (userAchievementData.earnedAt) {
		// Auto-claim is enabled, so rewards were already applied when earned
		return c.json({
			success: true,
			message: "Achievement already claimed",
			status: "claimed",
			achievement: {
				id: achievementData.id,
				name: achievementData.name,
				slug: achievementData.slug,
			},
			rewards: {
				points: achievementData.points,
				freezeTokens: achievementData.freezeTokenReward,
			},
			earnedAt: userAchievementData.earnedAt.toISOString(),
		});
	}

	// Not yet earned - still in progress
	return c.json(
		{
			success: false,
			error: "Achievement not yet earned",
			status: "in_progress",
			progress: userAchievementData.progress,
			progressTarget: userAchievementData.progressTarget,
			progressPercentage: Math.round(
				(userAchievementData.progress / userAchievementData.progressTarget) * 100
			),
		},
		400
	);
}
