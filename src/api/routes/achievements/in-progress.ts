import { and, count, desc, eq, gt, isNull } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { achievement, userAchievement } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ListInProgressAchievementsQuerySchema } from "../../lib/validations/achievements";

type AchievementsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/achievements/in-progress - List user's in-progress achievements
 */
export async function listInProgressAchievements(c: AchievementsContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate query params
	const queryResult = ListInProgressAchievementsQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { page, limit, category } = queryResult.data;
	const offset = (page - 1) * limit;

	// Build conditions: has progress > 0 but not yet earned
	const conditions = [
		eq(userAchievement.userId, user.id),
		gt(userAchievement.progress, 0),
		isNull(userAchievement.earnedAt),
		eq(achievement.active, true),
	];

	if (category) {
		conditions.push(eq(achievement.category, category));
	}

	// Count total in-progress achievements
	const [countResult] = await db
		.select({ count: count() })
		.from(userAchievement)
		.innerJoin(achievement, eq(userAchievement.achievementId, achievement.id))
		.where(and(...conditions));

	const total = countResult?.count ?? 0;

	// Get in-progress achievements
	const achievements = await db
		.select({
			// Achievement fields
			id: achievement.id,
			slug: achievement.slug,
			name: achievement.name,
			description: achievement.description,
			icon: achievement.icon,
			badgeImageUrl: achievement.badgeImageUrl,
			category: achievement.category,
			criteriaType: achievement.criteriaType,
			criteriaValue: achievement.criteriaValue,
			points: achievement.points,
			freezeTokenReward: achievement.freezeTokenReward,
			isMilestoneBadge: achievement.isMilestoneBadge,
			milestoneLevel: achievement.milestoneLevel,
			secret: achievement.secret,
			// User achievement fields
			progress: userAchievement.progress,
			progressTarget: userAchievement.progressTarget,
			updatedAt: userAchievement.updatedAt,
		})
		.from(userAchievement)
		.innerJoin(achievement, eq(userAchievement.achievementId, achievement.id))
		.where(and(...conditions))
		.orderBy(desc(userAchievement.updatedAt))
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		achievements: achievements.map((a) => ({
			id: a.id,
			slug: a.slug,
			name: a.name,
			description: a.description,
			icon: a.icon,
			badgeImageUrl: a.badgeImageUrl,
			category: a.category,
			criteriaType: a.criteriaType,
			criteriaValue: a.criteriaValue,
			points: a.points,
			freezeTokenReward: a.freezeTokenReward,
			isMilestoneBadge: a.isMilestoneBadge,
			milestoneLevel: a.milestoneLevel,
			secret: a.secret,
			progress: a.progress,
			progressTarget: a.progressTarget,
			progressPercentage: Math.round((a.progress / a.progressTarget) * 100),
			earnedAt: null,
			isEarned: false,
			lastUpdated: a.updatedAt.toISOString(),
		})),
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
}
