/**
 * Streak status values
 */
export type StreakStatus = "active" | "at_risk" | "broken";

/**
 * Streak data from GET /api/daily/streak
 */
export type StreakData = Readonly<{
	current: number;
	status: StreakStatus;
	startDate: string | null;
	lastCompletedDate: string | null;
	longest: number;
	longestStartDate: string | null;
	longestEndDate: string | null;
	totalDaysCompleted: number;
}>;

/**
 * Streak protection info
 */
export type ProtectionInfo = Readonly<{
	hasStreakProtection: boolean;
	freezeTokensAvailable: number;
	freezeTokensEarnedTotal: number;
	freezeTokensUsedTotal: number;
	lastFreezeUsedAt: string | null;
	graceDaysRemaining: number;
	graceDayUsedAt: string | null;
}>;

/**
 * Full response from GET /api/daily/streak
 */
export type StreakResponse = Readonly<{
	success: true;
	streak: StreakData;
	protection: ProtectionInfo;
}>;
