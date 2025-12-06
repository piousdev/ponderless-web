import { and, count, desc, eq, isNotNull } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { achievement, userAchievement } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ListEarnedAchievementsQuerySchema } from "../../lib/validations/achievements";

type AchievementsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/achievements/earned - List user's earned achievements
 */
export async function listEarnedAchievements(c: AchievementsContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate query params
	const queryResult = ListEarnedAchievementsQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { page, limit, category } = queryResult.data;
	const offset = (page - 1) * limit;

	// Build conditions
	const conditions = [
		eq(userAchievement.userId, user.id),
		isNotNull(userAchievement.earnedAt),
		eq(achievement.active, true),
	];

	if (category) {
		conditions.push(eq(achievement.category, category));
	}

	// Count total earned achievements
	const [countResult] = await db
		.select({ count: count() })
		.from(userAchievement)
		.innerJoin(achievement, eq(userAchievement.achievementId, achievement.id))
		.where(and(...conditions));

	const total = countResult?.count ?? 0;

	// Get earned achievements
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
			earnedAt: userAchievement.earnedAt,
		})
		.from(userAchievement)
		.innerJoin(achievement, eq(userAchievement.achievementId, achievement.id))
		.where(and(...conditions))
		.orderBy(desc(userAchievement.earnedAt))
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
			earnedAt: a.earnedAt?.toISOString() ?? null,
			isEarned: true,
		})),
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
}
