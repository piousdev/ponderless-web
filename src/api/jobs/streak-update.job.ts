/**
 * Streak Update Job (Midnight UTC)
 *
 * Updates all user streaks based on yesterday's activity:
 * - Increment or break streaks
 * - Use grace days or freeze tokens
 * - Award milestone tokens
 * - Check streak achievements
 */

import { eq } from "drizzle-orm";
import { db } from "../db";
import { batchJob, user } from "../db/schema";
import { logger } from "../lib/logger";
import { checkStreakAchievements } from "../services/adaptive/achievement.service";
import { BATCH_JOB } from "../services/adaptive/constants";
import { getUsersWithActiveStreaks, updateUserStreak } from "../services/adaptive/streak.service";

interface StreakJobResult {
	jobId: string;
	jobType: string;
	duration: number;
	recordsProcessed: number;
	recordsFailed: number;
	streaksIncremented: number;
	streaksBroken: number;
	graceDaysUsed: number;
	freezeTokensUsed: number;
	milestonesReached: number;
}

/**
 * Run the streak update job.
 */
export async function runStreakUpdateJob(): Promise<StreakJobResult> {
	const startTime = Date.now();
	let recordsProcessed = 0;
	let recordsFailed = 0;
	let streaksIncremented = 0;
	let streaksBroken = 0;
	let graceDaysUsed = 0;
	let freezeTokensUsed = 0;
	let milestonesReached = 0;

	const errors: Array<{ userId: string; message: string }> = [];

	// Create batch job record
	const jobs = await db
		.insert(batchJob)
		.values({
			jobType: BATCH_JOB.jobTypes.streakUpdate,
			startedAt: new Date(),
			status: "running",
		})
		.returning();

	const job = jobs[0];
	if (!job) {
		throw new Error("Failed to create batch job record");
	}

	logger.info({ jobId: job.id }, "Starting streak update job");

	try {
		// Get users with active streaks or recent activity
		const userIds = await getUsersWithActiveStreaks();
		logger.info({ userCount: userIds.length }, "Processing user streaks");

		// Also include all verified users to catch new streaks
		const allVerifiedUsers = await db
			.select({ id: user.id })
			.from(user)
			.where(eq(user.emailVerified, true));

		// Combine and deduplicate
		const allUserIds = [...new Set([...userIds, ...allVerifiedUsers.map((u) => u.id)])];

		// Process in chunks
		const chunkSize = BATCH_JOB.userChunkSize;
		for (let i = 0; i < allUserIds.length; i += chunkSize) {
			const chunk = allUserIds.slice(i, i + chunkSize);

			// Process chunk in parallel
			const results = await Promise.allSettled(
				chunk.map(async (userId) => {
					const result = await updateUserStreak(userId);

					// Check streak achievements after update
					await checkStreakAchievements(userId);

					return { userId, ...result };
				})
			);

			// Track results
			for (const result of results) {
				if (result.status === "fulfilled") {
					recordsProcessed++;
					const { action, milestoneReached } = result.value;

					switch (action) {
						case "incremented":
							streaksIncremented++;
							break;
						case "broken":
							streaksBroken++;
							break;
						case "grace_day_used":
							graceDaysUsed++;
							break;
						case "freeze_used":
							freezeTokensUsed++;
							break;
					}

					if (milestoneReached) {
						milestonesReached++;
					}
				} else {
					recordsFailed++;
					const failedUserId = chunk[results.indexOf(result)];
					errors.push({
						userId: failedUserId ?? "unknown",
						message: result.reason?.message ?? "Unknown error",
					});
				}
			}

			// Log progress
			const processed = Math.min(i + chunkSize, allUserIds.length);
			logger.info(
				{
					processed,
					total: allUserIds.length,
					percentage: Math.round((processed / allUserIds.length) * 100),
				},
				"Streak update progress"
			);
		}

		// Update job record as completed
		await db
			.update(batchJob)
			.set({
				status: "completed",
				completedAt: new Date(),
				recordsProcessed,
				recordsFailed,
				errorDetails: errors.length > 0 ? errors.slice(0, 100) : [],
			})
			.where(eq(batchJob.id, job.id));
	} catch (error) {
		// Update job record as failed
		await db
			.update(batchJob)
			.set({
				status: "failed",
				completedAt: new Date(),
				recordsProcessed,
				recordsFailed,
				errorDetails: [
					{
						message: error instanceof Error ? error.message : "Unknown error",
						stack: error instanceof Error ? error.stack : undefined,
					},
				],
			})
			.where(eq(batchJob.id, job.id));

		throw error;
	}

	const duration = Date.now() - startTime;

	logger.info(
		{
			jobId: job.id,
			duration,
			recordsProcessed,
			recordsFailed,
			streaksIncremented,
			streaksBroken,
			graceDaysUsed,
			freezeTokensUsed,
			milestonesReached,
		},
		"Streak update job completed"
	);

	return {
		jobId: job.id,
		jobType: BATCH_JOB.jobTypes.streakUpdate,
		duration,
		recordsProcessed,
		recordsFailed,
		streaksIncremented,
		streaksBroken,
		graceDaysUsed,
		freezeTokensUsed,
		milestonesReached,
	};
}

/**
 * Run streak update for a specific user (for testing/admin).
 */
export async function runStreakUpdateForUser(userId: string): Promise<{
	success: boolean;
	result?: Awaited<ReturnType<typeof updateUserStreak>>;
	error?: string;
}> {
	try {
		const result = await updateUserStreak(userId);
		await checkStreakAchievements(userId);
		return { success: true, result };
	} catch (error) {
		return {
			success: false,
			error: error instanceof Error ? error.message : "Unknown error",
		};
	}
}
