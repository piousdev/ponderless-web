import { and, count, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { achievement, userAchievement } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ListAchievementsQuerySchema } from "../../lib/validations/achievements";

type AchievementsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/achievements - List all achievements with user progress
 */
export async function listAchievements(c: AchievementsContext): Promise<Response> {
	const user = c.get("user");

	// Validate query params
	const queryResult = ListAchievementsQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { page, limit, category, includeSecret } = queryResult.data;
	const offset = (page - 1) * limit;

	// Build conditions for achievements
	const conditions = [eq(achievement.active, true)];

	if (category) {
		conditions.push(eq(achievement.category, category));
	}

	// Only include secret achievements if requested and user is authenticated
	if (!includeSecret || !user) {
		conditions.push(eq(achievement.secret, false));
	}

	// Count total achievements
	const [countResult] = await db
		.select({ count: count() })
		.from(achievement)
		.where(and(...conditions));

	const total = countResult?.count ?? 0;

	// Get achievements with optional user progress
	if (user) {
		// Authenticated: include user progress via LEFT JOIN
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
				criteriaMetadata: achievement.criteriaMetadata,
				moduleId: achievement.moduleId,
				isMilestoneBadge: achievement.isMilestoneBadge,
				milestoneLevel: achievement.milestoneLevel,
				points: achievement.points,
				freezeTokenReward: achievement.freezeTokenReward,
				secret: achievement.secret,
				displayOrder: achievement.displayOrder,
				// User progress fields (nullable from LEFT JOIN)
				progress: userAchievement.progress,
				progressTarget: userAchievement.progressTarget,
				earnedAt: userAchievement.earnedAt,
			})
			.from(achievement)
			.leftJoin(
				userAchievement,
				and(eq(userAchievement.achievementId, achievement.id), eq(userAchievement.userId, user.id))
			)
			.where(and(...conditions))
			.orderBy(achievement.displayOrder, achievement.name)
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
				criteriaMetadata: a.criteriaMetadata,
				moduleId: a.moduleId,
				isMilestoneBadge: a.isMilestoneBadge,
				milestoneLevel: a.milestoneLevel,
				points: a.points,
				freezeTokenReward: a.freezeTokenReward,
				secret: a.secret,
				displayOrder: a.displayOrder,
				// User-specific
				progress: a.progress ?? 0,
				progressTarget: a.progressTarget ?? a.criteriaValue,
				earnedAt: a.earnedAt?.toISOString() ?? null,
				isEarned: a.earnedAt !== null,
			})),
			pagination: {
				page,
				limit,
				total,
				totalPages: Math.ceil(total / limit),
			},
		});
	}

	// Unauthenticated: just return achievements without progress
	const achievements = await db
		.select({
			id: achievement.id,
			slug: achievement.slug,
			name: achievement.name,
			description: achievement.description,
			icon: achievement.icon,
			badgeImageUrl: achievement.badgeImageUrl,
			category: achievement.category,
			criteriaType: achievement.criteriaType,
			criteriaValue: achievement.criteriaValue,
			criteriaMetadata: achievement.criteriaMetadata,
			moduleId: achievement.moduleId,
			isMilestoneBadge: achievement.isMilestoneBadge,
			milestoneLevel: achievement.milestoneLevel,
			points: achievement.points,
			freezeTokenReward: achievement.freezeTokenReward,
			secret: achievement.secret,
			displayOrder: achievement.displayOrder,
		})
		.from(achievement)
		.where(and(...conditions))
		.orderBy(achievement.displayOrder, achievement.name)
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		achievements: achievements.map((a) => ({
			...a,
			progress: null,
			progressTarget: a.criteriaValue,
			earnedAt: null,
			isEarned: null,
		})),
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
}
