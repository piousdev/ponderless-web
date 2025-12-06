/**
 * Job Registration
 *
 * Registers all scheduled jobs when the server starts.
 * Jobs should be initialized after the database is ready.
 */

import { logger } from "../lib/logger";
import { BATCH_JOB } from "../services/adaptive/constants";
import { runDailyBatchJob } from "./daily-batch.job";
import { getJobStatuses, registerJob, stopAllJobs, triggerJob } from "./scheduler";
import { runStreakUpdateJob } from "./streak-update.job";

/**
 * Initialize all scheduled jobs.
 * Call this after the server and database are initialized.
 */
export function initializeJobs(): void {
	logger.info("Initializing scheduled jobs");

	// Streak Update Job - Midnight UTC
	registerJob(
		"streak-update",
		BATCH_JOB.streakUpdateCron, // "0 0 * * *"
		async () => {
			await runStreakUpdateJob();
		}
	);

	// Daily Batch Job - 3 AM UTC
	registerJob(
		"daily-batch",
		BATCH_JOB.dailyBatchCron, // "0 3 * * *"
		async () => {
			await runDailyBatchJob();
		}
	);

	logger.info({ jobs: getJobStatuses().map((j) => j.name) }, "Scheduled jobs initialized");
}

/**
 * Shutdown all jobs gracefully.
 * Call this during server shutdown.
 */
export function shutdownJobs(): void {
	logger.info("Shutting down scheduled jobs");
	stopAllJobs();
}

/**
 * Get status of all jobs (for monitoring/admin).
 */
export function getJobsStatus() {
	return getJobStatuses();
}

/**
 * Manually trigger a specific job.
 */
export async function triggerJobManually(
	jobName: "streak-update" | "daily-batch"
): Promise<boolean> {
	logger.info({ jobName }, "Manually triggering job");
	return triggerJob(jobName);
}

// Re-export for convenience
export { runDailyBatchForUser, runDailyBatchJob } from "./daily-batch.job";
export { runStreakUpdateForUser, runStreakUpdateJob } from "./streak-update.job";
