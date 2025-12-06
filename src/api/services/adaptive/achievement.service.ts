/**
 * Achievement Service
 *
 * Checks and awards achievements based on:
 * - Completion milestones (exercises, modules)
 * - Streak milestones (7, 14, 30, 60, 100, 365 days)
 * - Score milestones (perfect scores, average scores)
 * - Exploration achievements (all modules started)
 * - Special achievements (assessments, cross-module)
 */

import { and, count, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "../../db";
import {
	achievement,
	exerciseAttempt,
	moduleProgress,
	streak,
	userAchievement,
} from "../../db/schema";
import { logger } from "../../lib/logger";
import { ACHIEVEMENT_CRITERIA } from "./constants";
import { addFreezeTokens } from "./streak.service";

type AchievementRecord = typeof achievement.$inferSelect;
type UserAchievementRecord = typeof userAchievement.$inferSelect;

interface NewAchievement {
	achievementId: string;
	achievementName: string;
	category: string;
	points: number;
	freezeTokenReward: number;
}

/**
 * Get user's current value for a criteria type.
 */
async function getUserCriteriaValue(
	userId: string,
	criteriaType: string,
	metadata?: {
		moduleId?: string;
		moduleSlug?: string;
		exerciseType?: string;
	}
): Promise<number> {
	switch (criteriaType) {
		case ACHIEVEMENT_CRITERIA.exercisesCompleted: {
			const [result] = await db
				.select({ count: count() })
				.from(exerciseAttempt)
				.where(
					and(
						eq(exerciseAttempt.userId, userId),
						eq(exerciseAttempt.status, "completed"),
						metadata?.moduleId ? eq(exerciseAttempt.moduleId, metadata.moduleId) : undefined
					)
				);
			return result?.count ?? 0;
		}

		case ACHIEVEMENT_CRITERIA.modulesCompleted: {
			const [result] = await db
				.select({ count: count() })
				.from(moduleProgress)
				.where(and(eq(moduleProgress.userId, userId), eq(moduleProgress.status, "completed")));
			return result?.count ?? 0;
		}

		case ACHIEVEMENT_CRITERIA.perfectScores: {
			const [result] = await db
				.select({ count: count() })
				.from(exerciseAttempt)
				.where(
					and(
						eq(exerciseAttempt.userId, userId),
						eq(exerciseAttempt.status, "completed"),
						eq(exerciseAttempt.score, 100)
					)
				);
			return result?.count ?? 0;
		}

		case ACHIEVEMENT_CRITERIA.streakDays: {
			const [userStreak] = await db
				.select({ currentStreak: streak.currentStreak })
				.from(streak)
				.where(eq(streak.userId, userId))
				.limit(1);
			return userStreak?.currentStreak ?? 0;
		}

		case ACHIEVEMENT_CRITERIA.longestStreak: {
			const [userStreak] = await db
				.select({ longestStreak: streak.longestStreak })
				.from(streak)
				.where(eq(streak.userId, userId))
				.limit(1);
			return userStreak?.longestStreak ?? 0;
		}

		case ACHIEVEMENT_CRITERIA.averageScore: {
			const [result] = await db
				.select({
					avgScore: sql<number>`ROUND(AVG(${exerciseAttempt.score}))`,
				})
				.from(exerciseAttempt)
				.where(
					and(
						eq(exerciseAttempt.userId, userId),
						eq(exerciseAttempt.status, "completed"),
						isNotNull(exerciseAttempt.score)
					)
				);
			return result?.avgScore ?? 0;
		}

		case ACHIEVEMENT_CRITERIA.levelReached: {
			if (!metadata?.moduleId) return 0;
			const [progress] = await db
				.select({ currentLevel: moduleProgress.currentLevel })
				.from(moduleProgress)
				.where(
					and(eq(moduleProgress.userId, userId), eq(moduleProgress.moduleId, metadata.moduleId))
				)
				.limit(1);
			return progress?.currentLevel ?? 0;
		}

		case ACHIEVEMENT_CRITERIA.allModulesStarted: {
			const [startedCount] = await db
				.select({ count: count() })
				.from(moduleProgress)
				.where(
					and(eq(moduleProgress.userId, userId), sql`${moduleProgress.status} != 'not_started'`)
				);
			return startedCount?.count ?? 0;
		}

		default:
			return 0;
	}
}

/**
 * Check if user has already earned an achievement.
 */
async function hasEarnedAchievement(userId: string, achievementId: string): Promise<boolean> {
	const [existing] = await db
		.select({ earnedAt: userAchievement.earnedAt })
		.from(userAchievement)
		.where(
			and(eq(userAchievement.userId, userId), eq(userAchievement.achievementId, achievementId))
		)
		.limit(1);

	return existing?.earnedAt !== null;
}

/**
 * Award an achievement to a user.
 */
async function awardAchievement(
	userId: string,
	achievementRecord: AchievementRecord,
	currentValue: number
): Promise<void> {
	// Upsert user achievement
	await db
		.insert(userAchievement)
		.values({
			userId,
			achievementId: achievementRecord.id,
			progress: currentValue,
			progressTarget: achievementRecord.criteriaValue,
			earnedAt: new Date(),
		})
		.onConflictDoUpdate({
			target: [userAchievement.userId, userAchievement.achievementId],
			set: {
				progress: currentValue,
				earnedAt: new Date(),
				updatedAt: new Date(),
			},
		});

	// Award freeze tokens if applicable
	if (achievementRecord.freezeTokenReward > 0) {
		await addFreezeTokens(userId, achievementRecord.freezeTokenReward);
	}

	logger.info(
		{
			userId,
			achievementId: achievementRecord.id,
			achievementSlug: achievementRecord.slug,
			points: achievementRecord.points,
			freezeTokens: achievementRecord.freezeTokenReward,
		},
		"Achievement awarded"
	);
}

/**
 * Update progress on an achievement without awarding it.
 */
async function updateAchievementProgress(
	userId: string,
	achievementId: string,
	currentValue: number,
	targetValue: number
): Promise<void> {
	await db
		.insert(userAchievement)
		.values({
			userId,
			achievementId,
			progress: currentValue,
			progressTarget: targetValue,
		})
		.onConflictDoUpdate({
			target: [userAchievement.userId, userAchievement.achievementId],
			set: {
				progress: currentValue,
				updatedAt: new Date(),
			},
		});
}

/**
 * Check all achievements for a user and award any earned.
 */
export async function checkAllAchievements(userId: string): Promise<NewAchievement[]> {
	// Get all active achievements
	const achievements = await db.select().from(achievement).where(eq(achievement.active, true));

	const newlyEarned: NewAchievement[] = [];

	for (const ach of achievements) {
		// Skip if already earned
		const alreadyEarned = await hasEarnedAchievement(userId, ach.id);
		if (alreadyEarned) continue;

		// Get current value for this criteria
		const currentValue = await getUserCriteriaValue(
			userId,
			ach.criteriaType,
			ach.criteriaMetadata ?? undefined
		);

		// Check if earned
		if (currentValue >= ach.criteriaValue) {
			await awardAchievement(userId, ach, currentValue);
			newlyEarned.push({
				achievementId: ach.id,
				achievementName: ach.name,
				category: ach.category,
				points: ach.points,
				freezeTokenReward: ach.freezeTokenReward,
			});
		} else {
			// Update progress
			await updateAchievementProgress(userId, ach.id, currentValue, ach.criteriaValue);
		}
	}

	return newlyEarned;
}

/**
 * Check specific category of achievements.
 */
export async function checkCategoryAchievements(
	userId: string,
	category: string
): Promise<NewAchievement[]> {
	const achievements = await db
		.select()
		.from(achievement)
		.where(and(eq(achievement.active, true), eq(achievement.category, category)));

	const newlyEarned: NewAchievement[] = [];

	for (const ach of achievements) {
		const alreadyEarned = await hasEarnedAchievement(userId, ach.id);
		if (alreadyEarned) continue;

		const currentValue = await getUserCriteriaValue(
			userId,
			ach.criteriaType,
			ach.criteriaMetadata ?? undefined
		);

		if (currentValue >= ach.criteriaValue) {
			await awardAchievement(userId, ach, currentValue);
			newlyEarned.push({
				achievementId: ach.id,
				achievementName: ach.name,
				category: ach.category,
				points: ach.points,
				freezeTokenReward: ach.freezeTokenReward,
			});
		} else {
			await updateAchievementProgress(userId, ach.id, currentValue, ach.criteriaValue);
		}
	}

	return newlyEarned;
}

/**
 * Check streak achievements specifically (called after streak update).
 */
export async function checkStreakAchievements(userId: string): Promise<NewAchievement[]> {
	return checkCategoryAchievements(userId, "streak");
}

/**
 * Check completion achievements (called after exercise completion).
 */
export async function checkCompletionAchievements(userId: string): Promise<NewAchievement[]> {
	return checkCategoryAchievements(userId, "completion");
}

/**
 * Check score achievements (called after exercise completion).
 */
export async function checkScoreAchievements(userId: string): Promise<NewAchievement[]> {
	return checkCategoryAchievements(userId, "score");
}

/**
 * Check module milestone achievements.
 */
export async function checkModuleMilestones(
	userId: string,
	moduleId: string
): Promise<NewAchievement[]> {
	// Get milestone badges for this module
	const milestoneAchievements = await db
		.select()
		.from(achievement)
		.where(
			and(
				eq(achievement.active, true),
				eq(achievement.moduleId, moduleId),
				eq(achievement.isMilestoneBadge, true)
			)
		);

	const newlyEarned: NewAchievement[] = [];

	for (const ach of milestoneAchievements) {
		const alreadyEarned = await hasEarnedAchievement(userId, ach.id);
		if (alreadyEarned) continue;

		const currentValue = await getUserCriteriaValue(userId, ach.criteriaType, {
			moduleId,
			...ach.criteriaMetadata,
		});

		if (currentValue >= ach.criteriaValue) {
			await awardAchievement(userId, ach, currentValue);
			newlyEarned.push({
				achievementId: ach.id,
				achievementName: ach.name,
				category: ach.category,
				points: ach.points,
				freezeTokenReward: ach.freezeTokenReward,
			});
		}
	}

	return newlyEarned;
}

/**
 * Get user's achievements with progress.
 */
export async function getUserAchievements(
	userId: string
): Promise<Array<UserAchievementRecord & { achievement: AchievementRecord }>> {
	const results = await db
		.select({
			userAchievement: userAchievement,
			achievement: achievement,
		})
		.from(userAchievement)
		.innerJoin(achievement, eq(userAchievement.achievementId, achievement.id))
		.where(eq(userAchievement.userId, userId))
		.orderBy(desc(userAchievement.earnedAt));

	return results.map((r) => ({
		...r.userAchievement,
		achievement: r.achievement,
	}));
}

/**
 * Get user's earned achievements only.
 */
export async function getEarnedAchievements(
	userId: string
): Promise<Array<UserAchievementRecord & { achievement: AchievementRecord }>> {
	const results = await db
		.select({
			userAchievement: userAchievement,
			achievement: achievement,
		})
		.from(userAchievement)
		.innerJoin(achievement, eq(userAchievement.achievementId, achievement.id))
		.where(and(eq(userAchievement.userId, userId), isNotNull(userAchievement.earnedAt)))
		.orderBy(desc(userAchievement.earnedAt));

	return results.map((r) => ({
		...r.userAchievement,
		achievement: r.achievement,
	}));
}

/**
 * Get total points earned from achievements.
 */
export async function getTotalAchievementPoints(userId: string): Promise<number> {
	const [result] = await db
		.select({
			totalPoints: sql<number>`COALESCE(SUM(${achievement.points}), 0)`,
		})
		.from(userAchievement)
		.innerJoin(achievement, eq(userAchievement.achievementId, achievement.id))
		.where(and(eq(userAchievement.userId, userId), isNotNull(userAchievement.earnedAt)));

	return result?.totalPoints ?? 0;
}

/**
 * Get achievement leaderboard.
 */
export async function getAchievementLeaderboard(
	limit: number = 10
): Promise<Array<{ userId: string; totalPoints: number; achievementCount: number }>> {
	const results = await db
		.select({
			userId: userAchievement.userId,
			totalPoints: sql<number>`COALESCE(SUM(${achievement.points}), 0)`,
			achievementCount: count(),
		})
		.from(userAchievement)
		.innerJoin(achievement, eq(userAchievement.achievementId, achievement.id))
		.where(isNotNull(userAchievement.earnedAt))
		.groupBy(userAchievement.userId)
		.orderBy(sql`COALESCE(SUM(${achievement.points}), 0) DESC`)
		.limit(limit);

	return results.map((r) => ({
		userId: r.userId,
		totalPoints: Number(r.totalPoints),
		achievementCount: r.achievementCount,
	}));
}

/**
 * Mark achievement as notified.
 */
export async function markAchievementNotified(
	userId: string,
	achievementId: string
): Promise<void> {
	await db
		.update(userAchievement)
		.set({ notifiedAt: new Date(), updatedAt: new Date() })
		.where(
			and(eq(userAchievement.userId, userId), eq(userAchievement.achievementId, achievementId))
		);
}

/**
 * Get unnotified achievements for a user.
 */
export async function getUnnotifiedAchievements(
	userId: string
): Promise<Array<UserAchievementRecord & { achievement: AchievementRecord }>> {
	const results = await db
		.select({
			userAchievement: userAchievement,
			achievement: achievement,
		})
		.from(userAchievement)
		.innerJoin(achievement, eq(userAchievement.achievementId, achievement.id))
		.where(
			and(
				eq(userAchievement.userId, userId),
				isNotNull(userAchievement.earnedAt),
				sql`${userAchievement.notifiedAt} IS NULL`
			)
		)
		.orderBy(desc(userAchievement.earnedAt));

	return results.map((r) => ({
		...r.userAchievement,
		achievement: r.achievement,
	}));
}
