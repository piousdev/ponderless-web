/**
 * Streak Service
 *
 * Manages user activity streaks with:
 * - Daily completion tracking
 * - Grace day handling (1 free miss)
 * - Freeze token consumption (earned through milestones)
 * - Milestone token awards (7, 14, 30, 60, 100, 365 days)
 * - Longest streak tracking
 * - Streak history logging
 */

import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../../db";
import { exerciseAttempt, streak, streakHistory } from "../../db/schema";
import { logger } from "../../lib/logger";
import { STREAK_MILESTONES } from "./constants";

type StreakRecord = typeof streak.$inferSelect;

interface StreakUpdateResult {
	previousStreak: number;
	currentStreak: number;
	action: "incremented" | "maintained" | "broken" | "grace_day_used" | "freeze_used";
	freezeTokensAwarded: number;
	milestoneReached: number | null;
}

/**
 * Get yesterday's date as ISO string (YYYY-MM-DD).
 */
function getYesterdayDate(): string {
	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	return yesterday.toISOString().slice(0, 10);
}

/**
 * Get today's date as ISO string (YYYY-MM-DD).
 */
function getTodayDate(): string {
	return new Date().toISOString().slice(0, 10);
}

/**
 * Check if a user completed any exercise on a given date.
 */
async function hasCompletedExerciseOnDate(userId: string, date: string): Promise<boolean> {
	const startOfDay = new Date(`${date}T00:00:00.000Z`);
	const endOfDay = new Date(`${date}T23:59:59.999Z`);

	const [completion] = await db
		.select({ id: exerciseAttempt.id })
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, userId),
				eq(exerciseAttempt.status, "completed"),
				gte(exerciseAttempt.completedAt, startOfDay),
				sql`${exerciseAttempt.completedAt} <= ${endOfDay}`
			)
		)
		.limit(1);

	return !!completion;
}

/**
 * Get or create streak record for a user.
 */
async function getOrCreateStreak(userId: string): Promise<StreakRecord> {
	const [existing] = await db.select().from(streak).where(eq(streak.userId, userId)).limit(1);

	if (existing) {
		return existing;
	}

	// Create new streak record
	const created = await db
		.insert(streak)
		.values({
			userId,
			currentStreak: 0,
			longestStreak: 0,
			freezeTokensAvailable: 0,
			freezeTokensEarnedTotal: 0,
			freezeTokensUsedTotal: 0,
			graceDaysRemaining: STREAK_MILESTONES.graceDaysMax,
			totalDaysCompleted: 0,
		})
		.returning();

	const newStreak = created[0];
	if (!newStreak) {
		throw new Error("Failed to create streak record");
	}
	return newStreak;
}

/**
 * Check if a milestone was reached and calculate tokens to award.
 */
function checkMilestone(streakDays: number): { milestone: number | null; tokens: number } {
	const milestones = STREAK_MILESTONES.milestones;
	const tokensMap = STREAK_MILESTONES.tokensPerMilestone;

	// Check if current streak day is exactly a milestone
	for (const milestone of milestones) {
		if (streakDays === milestone) {
			return {
				milestone,
				tokens: tokensMap[milestone as keyof typeof tokensMap] ?? 0,
			};
		}
	}

	return { milestone: null, tokens: 0 };
}

/**
 * Log streak to history when it ends.
 */
async function logStreakHistory(
	userId: string,
	streakLength: number,
	startDate: string,
	endDate: string,
	endReason: "broken" | "freeze_used" | "ongoing"
): Promise<void> {
	if (streakLength <= 0) return;

	await db.insert(streakHistory).values({
		userId,
		streakLength,
		startDate,
		endDate,
		endReason,
	});
}

/**
 * Update streak for a user (called during midnight batch job).
 * Logic:
 * 1. Check if user completed exercise yesterday
 * 2. If yes: increment streak, check milestones
 * 3. If no: try grace day, then freeze token, then break streak
 */
export async function updateUserStreak(userId: string): Promise<StreakUpdateResult> {
	const today = getTodayDate();
	const yesterday = getYesterdayDate();
	const currentStreak = await getOrCreateStreak(userId);

	// Check if already processed today
	if (currentStreak.lastCompletedDate === today) {
		return {
			previousStreak: currentStreak.currentStreak,
			currentStreak: currentStreak.currentStreak,
			action: "maintained",
			freezeTokensAwarded: 0,
			milestoneReached: null,
		};
	}

	const completedYesterday = await hasCompletedExerciseOnDate(userId, yesterday);
	const previousStreakValue = currentStreak.currentStreak;

	if (completedYesterday) {
		// Increment streak
		const newStreakValue = previousStreakValue + 1;
		const { milestone, tokens } = checkMilestone(newStreakValue);

		// Check if this is a new longest streak
		const newLongestStreak = Math.max(currentStreak.longestStreak, newStreakValue);
		const longestStreakChanged = newLongestStreak > currentStreak.longestStreak;

		await db
			.update(streak)
			.set({
				currentStreak: newStreakValue,
				lastCompletedDate: yesterday,
				streakStartDate: currentStreak.streakStartDate ?? yesterday,
				longestStreak: newLongestStreak,
				longestStreakStartDate: longestStreakChanged
					? (currentStreak.streakStartDate ?? yesterday)
					: currentStreak.longestStreakStartDate,
				longestStreakEndDate: longestStreakChanged ? yesterday : currentStreak.longestStreakEndDate,
				freezeTokensAvailable: currentStreak.freezeTokensAvailable + tokens,
				freezeTokensEarnedTotal: currentStreak.freezeTokensEarnedTotal + tokens,
				totalDaysCompleted: currentStreak.totalDaysCompleted + 1,
				// Reset grace day after consistent activity
				graceDaysRemaining:
					newStreakValue % STREAK_MILESTONES.graceDayResetDays === 0
						? STREAK_MILESTONES.graceDaysMax
						: currentStreak.graceDaysRemaining,
				updatedAt: new Date(),
			})
			.where(eq(streak.userId, userId));

		logger.info(
			{
				userId,
				previousStreak: previousStreakValue,
				newStreak: newStreakValue,
				milestone,
				tokensAwarded: tokens,
			},
			"Streak incremented"
		);

		return {
			previousStreak: previousStreakValue,
			currentStreak: newStreakValue,
			action: "incremented",
			freezeTokensAwarded: tokens,
			milestoneReached: milestone,
		};
	}

	// User didn't complete yesterday - try to save the streak

	// Option 1: Use grace day (free)
	if (currentStreak.graceDaysRemaining > 0) {
		await db
			.update(streak)
			.set({
				graceDaysRemaining: currentStreak.graceDaysRemaining - 1,
				graceDayUsedAt: new Date(),
				updatedAt: new Date(),
			})
			.where(eq(streak.userId, userId));

		logger.info(
			{
				userId,
				currentStreak: previousStreakValue,
				graceDaysRemaining: currentStreak.graceDaysRemaining - 1,
			},
			"Grace day used"
		);

		return {
			previousStreak: previousStreakValue,
			currentStreak: previousStreakValue,
			action: "grace_day_used",
			freezeTokensAwarded: 0,
			milestoneReached: null,
		};
	}

	// Option 2: Auto-use freeze token if available
	if (currentStreak.freezeTokensAvailable > 0) {
		await db
			.update(streak)
			.set({
				freezeTokensAvailable: currentStreak.freezeTokensAvailable - 1,
				freezeTokensUsedTotal: currentStreak.freezeTokensUsedTotal + 1,
				lastFreezeUsedAt: new Date(),
				updatedAt: new Date(),
			})
			.where(eq(streak.userId, userId));

		// Log to history as freeze used
		if (currentStreak.streakStartDate) {
			await logStreakHistory(
				userId,
				previousStreakValue,
				currentStreak.streakStartDate,
				yesterday,
				"freeze_used"
			);
		}

		logger.info(
			{
				userId,
				currentStreak: previousStreakValue,
				freezeTokensRemaining: currentStreak.freezeTokensAvailable - 1,
			},
			"Freeze token used"
		);

		return {
			previousStreak: previousStreakValue,
			currentStreak: previousStreakValue,
			action: "freeze_used",
			freezeTokensAwarded: 0,
			milestoneReached: null,
		};
	}

	// Option 3: Break the streak
	// Log to history before breaking
	if (currentStreak.streakStartDate && previousStreakValue > 0) {
		await logStreakHistory(
			userId,
			previousStreakValue,
			currentStreak.streakStartDate,
			yesterday,
			"broken"
		);
	}

	await db
		.update(streak)
		.set({
			currentStreak: 0,
			streakStartDate: null,
			lastCompletedDate: currentStreak.lastCompletedDate, // Keep last completed
			graceDaysRemaining: STREAK_MILESTONES.graceDaysMax, // Reset grace day
			updatedAt: new Date(),
		})
		.where(eq(streak.userId, userId));

	logger.info({ userId, previousStreak: previousStreakValue }, "Streak broken");

	return {
		previousStreak: previousStreakValue,
		currentStreak: 0,
		action: "broken",
		freezeTokensAwarded: 0,
		milestoneReached: null,
	};
}

/**
 * Get streak for a user.
 */
export async function getUserStreak(userId: string): Promise<StreakRecord> {
	return getOrCreateStreak(userId);
}

/**
 * Get streak history for a user.
 */
export async function getStreakHistory(
	userId: string,
	limit: number = 10
): Promise<Array<typeof streakHistory.$inferSelect>> {
	return db
		.select()
		.from(streakHistory)
		.where(eq(streakHistory.userId, userId))
		.orderBy(desc(streakHistory.createdAt))
		.limit(limit);
}

/**
 * Manually add freeze tokens (e.g., admin action, achievement reward).
 */
export async function addFreezeTokens(userId: string, tokens: number): Promise<void> {
	const current = await getOrCreateStreak(userId);

	await db
		.update(streak)
		.set({
			freezeTokensAvailable: current.freezeTokensAvailable + tokens,
			freezeTokensEarnedTotal: current.freezeTokensEarnedTotal + tokens,
			updatedAt: new Date(),
		})
		.where(eq(streak.userId, userId));

	logger.info({ userId, tokensAdded: tokens }, "Freeze tokens added");
}

/**
 * Record a completion for today (called when user completes an exercise).
 * This doesn't update the streak count - that's done by the midnight batch.
 * This just records that the user was active today.
 */
export async function recordDailyCompletion(userId: string): Promise<void> {
	const today = getTodayDate();
	const current = await getOrCreateStreak(userId);

	// Only update if not already recorded for today
	if (current.lastCompletedDate !== today) {
		// If this is the first completion and streak was 0, set start date
		const streakStartDate = current.currentStreak === 0 ? today : current.streakStartDate;

		await db
			.update(streak)
			.set({
				lastCompletedDate: today,
				streakStartDate,
				totalDaysCompleted: current.totalDaysCompleted + 1,
				updatedAt: new Date(),
			})
			.where(eq(streak.userId, userId));

		logger.debug({ userId, date: today }, "Daily completion recorded");
	}
}

/**
 * Get all users with active streaks (for batch processing).
 */
export async function getUsersWithActiveStreaks(): Promise<string[]> {
	const users = await db
		.select({ userId: streak.userId })
		.from(streak)
		.where(sql`${streak.currentStreak} > 0 OR ${streak.lastCompletedDate} IS NOT NULL`);

	return users.map((u) => u.userId);
}

/**
 * Get streak leaderboard.
 */
export async function getStreakLeaderboard(
	limit: number = 10
): Promise<Array<{ userId: string; currentStreak: number; longestStreak: number }>> {
	return db
		.select({
			userId: streak.userId,
			currentStreak: streak.currentStreak,
			longestStreak: streak.longestStreak,
		})
		.from(streak)
		.where(sql`${streak.currentStreak} > 0`)
		.orderBy(desc(streak.currentStreak))
		.limit(limit);
}
