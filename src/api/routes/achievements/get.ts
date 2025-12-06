import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { achievement, module, userAchievement } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { AchievementSlugParamSchema } from "../../lib/validations/achievements";

type AchievementsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/achievements/:slug - Get a single achievement by slug
 */
export async function getAchievementBySlug(c: AchievementsContext): Promise<Response> {
	const user = c.get("user");

	// Validate path param
	const paramResult = AchievementSlugParamSchema.safeParse(c.req.param());
	if (!paramResult.success) {
		return c.json(
			{ error: "Invalid slug parameter", details: paramResult.error.flatten().fieldErrors },
			400
		);
	}

	const { slug } = paramResult.data;

	// Build base conditions
	const conditions = [eq(achievement.slug, slug), eq(achievement.active, true)];

	// Get achievement with optional user progress
	if (user) {
		const [result] = await db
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
				moduleName: module.name,
				moduleSlug: module.slug,
				isMilestoneBadge: achievement.isMilestoneBadge,
				milestoneLevel: achievement.milestoneLevel,
				points: achievement.points,
				freezeTokenReward: achievement.freezeTokenReward,
				secret: achievement.secret,
				displayOrder: achievement.displayOrder,
				createdAt: achievement.createdAt,
				// User progress fields
				progress: userAchievement.progress,
				progressTarget: userAchievement.progressTarget,
				earnedAt: userAchievement.earnedAt,
			})
			.from(achievement)
			.leftJoin(module, eq(achievement.moduleId, module.id))
			.leftJoin(
				userAchievement,
				and(eq(userAchievement.achievementId, achievement.id), eq(userAchievement.userId, user.id))
			)
			.where(and(...conditions))
			.limit(1);

		if (!result) {
			return c.json({ error: "Achievement not found" }, 404);
		}

		// Don't show secret achievements unless user has started progress or earned them
		if (result.secret && result.progress === null && result.earnedAt === null) {
			return c.json({ error: "Achievement not found" }, 404);
		}

		return c.json({
			success: true,
			achievement: {
				id: result.id,
				slug: result.slug,
				name: result.name,
				description: result.description,
				icon: result.icon,
				badgeImageUrl: result.badgeImageUrl,
				category: result.category,
				criteriaType: result.criteriaType,
				criteriaValue: result.criteriaValue,
				criteriaMetadata: result.criteriaMetadata,
				module: result.moduleId
					? {
							id: result.moduleId,
							name: result.moduleName,
							slug: result.moduleSlug,
						}
					: null,
				isMilestoneBadge: result.isMilestoneBadge,
				milestoneLevel: result.milestoneLevel,
				points: result.points,
				freezeTokenReward: result.freezeTokenReward,
				secret: result.secret,
				displayOrder: result.displayOrder,
				createdAt: result.createdAt.toISOString(),
				// User-specific
				progress: result.progress ?? 0,
				progressTarget: result.progressTarget ?? result.criteriaValue,
				earnedAt: result.earnedAt?.toISOString() ?? null,
				isEarned: result.earnedAt !== null,
			},
		});
	}

	// Unauthenticated: get achievement without progress
	const [result] = await db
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
			moduleName: module.name,
			moduleSlug: module.slug,
			isMilestoneBadge: achievement.isMilestoneBadge,
			milestoneLevel: achievement.milestoneLevel,
			points: achievement.points,
			freezeTokenReward: achievement.freezeTokenReward,
			secret: achievement.secret,
			displayOrder: achievement.displayOrder,
			createdAt: achievement.createdAt,
		})
		.from(achievement)
		.leftJoin(module, eq(achievement.moduleId, module.id))
		.where(and(...conditions, eq(achievement.secret, false)))
		.limit(1);

	if (!result) {
		return c.json({ error: "Achievement not found" }, 404);
	}

	return c.json({
		success: true,
		achievement: {
			id: result.id,
			slug: result.slug,
			name: result.name,
			description: result.description,
			icon: result.icon,
			badgeImageUrl: result.badgeImageUrl,
			category: result.category,
			criteriaType: result.criteriaType,
			criteriaValue: result.criteriaValue,
			criteriaMetadata: result.criteriaMetadata,
			module: result.moduleId
				? {
						id: result.moduleId,
						name: result.moduleName,
						slug: result.moduleSlug,
					}
				: null,
			isMilestoneBadge: result.isMilestoneBadge,
			milestoneLevel: result.milestoneLevel,
			points: result.points,
			freezeTokenReward: result.freezeTokenReward,
			secret: result.secret,
			displayOrder: result.displayOrder,
			createdAt: result.createdAt.toISOString(),
			// No user data for unauthenticated
			progress: null,
			progressTarget: result.criteriaValue,
			earnedAt: null,
			isEarned: null,
		},
	});
}
