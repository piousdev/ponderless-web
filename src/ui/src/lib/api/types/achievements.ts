/**
 * Achievement category
 */
export type AchievementCategory =
	| "streak"
	| "completion"
	| "score"
	| "exploration"
	| "milestone"
	| "special";

/**
 * Achievement criteria type
 */
export type CriteriaType =
	| "streak_days"
	| "exercises_completed"
	| "module_completed"
	| "level_reached"
	| "score_achieved"
	| "time_spent"
	| "custom";

/**
 * Achievement criteria metadata
 */
export type CriteriaMetadata = Readonly<{
	moduleId?: string;
	moduleSlug?: string;
	exerciseType?: string;
	scorePercentage?: number;
	level?: number;
}>;

/**
 * Achievement definition
 */
export type Achievement = Readonly<{
	id: string;
	name: string;
	slug: string;
	description: string;
	icon: string;
	badgeImageUrl: string | null;
	category: AchievementCategory;
	criteriaType: CriteriaType;
	criteriaValue: number;
	criteriaMetadata: CriteriaMetadata | null;
	moduleId: string | null;
	isMilestoneBadge: boolean;
	milestoneLevel: number | null;
	points: number;
	freezeTokenReward: number;
	secret: boolean;
	displayOrder: number;
}>;

/**
 * User's progress toward an achievement
 */
export type UserAchievement = Readonly<{
	achievementId: string;
	achievement: Achievement;
	progress: number;
	progressTarget: number;
	earnedAt: string | null;
	notifiedAt: string | null;
}>;

/**
 * Response from GET /api/achievements/earned
 */
export type EarnedAchievementsResponse = Readonly<{
	success: true;
	achievements: readonly UserAchievement[];
	total: number;
}>;

/**
 * Response from GET /api/achievements/in-progress
 */
export type InProgressAchievementsResponse = Readonly<{
	success: true;
	achievements: readonly UserAchievement[];
}>;

/**
 * Response from GET /api/achievements
 */
export type AllAchievementsResponse = Readonly<{
	success: true;
	achievements: readonly (Achievement & {
		userProgress?: {
			progress: number;
			progressTarget: number;
			earnedAt: string | null;
		};
	})[];
	categories: readonly AchievementCategory[];
}>;
