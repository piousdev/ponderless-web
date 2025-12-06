/**
 * Daily Batch Job (3 AM UTC)
 *
 * Runs the following tasks for all active users:
 * 1. Compute performance summaries (7/30/all time windows)
 * 2. Update adaptive profiles
 * 3. Detect interventions
 * 4. Generate daily assignments
 * 5. Expire old assignments
 * 6. Check achievements
 */

import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { batchJob, moduleProgress, user } from "../db/schema";
import { logger } from "../lib/logger";
import { checkAllAchievements } from "../services/adaptive/achievement.service";
import {
	computeAdaptiveProfile,
	updateAdaptiveProfile,
} from "../services/adaptive/adaptive-profile.service";
import { BATCH_JOB, TIME_WINDOWS } from "../services/adaptive/constants";
import {
	expireOldAssignments,
	generateDailyAssignment,
} from "../services/adaptive/daily-assignment.service";
import { processInterventions } from "../services/adaptive/intervention.service";
import { computePerformanceSummary } from "../services/adaptive/performance-summary.service";

interface BatchJobResult {
	jobId: string;
	jobType: string;
	duration: number;
	recordsProcessed: number;
	recordsFailed: number;
	errors: Array<{ userId: string; message: string }>;
}

/**
 * Get all active users.
 */
async function getActiveUsers(): Promise<string[]> {
	const users = await db.select({ id: user.id }).from(user).where(eq(user.emailVerified, true));

	return users.map((u) => u.id);
}

/**
 * Get user's module IDs (modules they've started).
 */
async function getUserModuleIds(userId: string): Promise<string[]> {
	const modules = await db
		.select({ moduleId: moduleProgress.moduleId })
		.from(moduleProgress)
		.where(sql`${moduleProgress.userId} = ${userId} AND ${moduleProgress.status} != 'not_started'`);

	return modules.map((m) => m.moduleId);
}

/**
 * Process a single user's adaptive updates.
 */
async function processUser(userId: string): Promise<{ success: boolean; error?: string }> {
	try {
		// Get user's modules
		const moduleIds = await getUserModuleIds(userId);

		// For each module, update summaries, profiles, and check interventions
		for (const moduleId of moduleIds) {
			// 1. Compute performance summaries for all time windows
			await computePerformanceSummary(userId, moduleId, TIME_WINDOWS.last7Days);
			await computePerformanceSummary(userId, moduleId, TIME_WINDOWS.last30Days);
			await computePerformanceSummary(userId, moduleId, TIME_WINDOWS.allTime);

			// 2. Compute and update adaptive profile
			const metrics = await computeAdaptiveProfile(userId, moduleId);
			await updateAdaptiveProfile(userId, moduleId, metrics, "daily_batch");

			// 3. Detect and create interventions
			await processInterventions(userId, moduleId);
		}

		// 4. Generate daily assignment
		await generateDailyAssignment(userId);

		// 5. Check achievements
		await checkAllAchievements(userId);

		return { success: true };
	} catch (error) {
		const message = error instanceof Error ? error.message : "Unknown error";
		logger.error({ userId, error }, "Failed to process user in daily batch");
		return { success: false, error: message };
	}
}

/**
 * Run the daily batch job.
 */
export async function runDailyBatchJob(): Promise<BatchJobResult> {
	const startTime = Date.now();
	const errors: Array<{ userId: string; message: string }> = [];
	let recordsProcessed = 0;
	let recordsFailed = 0;

	// Create batch job record
	const jobs = await db
		.insert(batchJob)
		.values({
			jobType: BATCH_JOB.jobTypes.dailyAdaptation,
			startedAt: new Date(),
			status: "running",
		})
		.returning();

	const job = jobs[0];
	if (!job) {
		throw new Error("Failed to create batch job record");
	}

	logger.info({ jobId: job.id }, "Starting daily batch job");

	try {
		// Expire old assignments first
		const expiredCount = await expireOldAssignments();
		logger.info({ expiredCount }, "Expired old assignments");

		// Get all active users
		const userIds = await getActiveUsers();
		logger.info({ userCount: userIds.length }, "Processing users");

		// Process in chunks
		const chunkSize = BATCH_JOB.userChunkSize;
		for (let i = 0; i < userIds.length; i += chunkSize) {
			const chunk = userIds.slice(i, i + chunkSize);

			// Process chunk in parallel
			const results = await Promise.all(
				chunk.map(async (userId) => {
					const result = await processUser(userId);
					return { userId, ...result };
				})
			);

			// Track results
			for (const result of results) {
				if (result.success) {
					recordsProcessed++;
				} else {
					recordsFailed++;
					if (result.error) {
						errors.push({ userId: result.userId, message: result.error });
					}
				}
			}

			// Log progress
			const processed = Math.min(i + chunkSize, userIds.length);
			logger.info(
				{
					processed,
					total: userIds.length,
					percentage: Math.round((processed / userIds.length) * 100),
				},
				"Batch progress"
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
				errorDetails: errors.length > 0 ? errors.slice(0, 100) : [], // Limit stored errors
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
			errorCount: errors.length,
		},
		"Daily batch job completed"
	);

	return {
		jobId: job.id,
		jobType: BATCH_JOB.jobTypes.dailyAdaptation,
		duration,
		recordsProcessed,
		recordsFailed,
		errors,
	};
}

/**
 * Run the daily batch job for a specific user (for testing/admin).
 */
export async function runDailyBatchForUser(userId: string): Promise<{
	success: boolean;
	error?: string;
}> {
	return processUser(userId);
}
