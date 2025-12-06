/**
 * Job Scheduler
 *
 * Manages scheduled cron jobs using Croner (Bun-compatible).
 * Jobs are started when the server initializes.
 */

import { Cron, type CronOptions } from "croner";
import { logger } from "../lib/logger";

interface ScheduledJob {
	name: string;
	cron: Cron;
	enabled: boolean;
}

const scheduledJobs: Map<string, ScheduledJob> = new Map();

/**
 * Register a new scheduled job.
 */
export function registerJob(
	name: string,
	cronPattern: string,
	handler: () => Promise<void>,
	options?: Partial<CronOptions>
): void {
	if (scheduledJobs.has(name)) {
		logger.warn({ jobName: name }, "Job already registered, skipping");
		return;
	}

	const cron = new Cron(
		cronPattern,
		{
			timezone: "UTC",
			catch: (error) => {
				logger.error({ jobName: name, error }, "Scheduled job error");
			},
			...options,
		},
		async () => {
			logger.info({ jobName: name }, "Starting scheduled job");
			const startTime = Date.now();

			try {
				await handler();
				const duration = Date.now() - startTime;
				logger.info({ jobName: name, durationMs: duration }, "Scheduled job completed");
			} catch (error) {
				logger.error({ jobName: name, error }, "Scheduled job failed");
			}
		}
	);

	scheduledJobs.set(name, {
		name,
		cron,
		enabled: true,
	});

	logger.info(
		{
			jobName: name,
			cronPattern,
			nextRun: cron.nextRun()?.toISOString(),
		},
		"Scheduled job registered"
	);
}

/**
 * Stop a specific job.
 */
export function stopJob(name: string): boolean {
	const job = scheduledJobs.get(name);
	if (!job) {
		return false;
	}

	job.cron.stop();
	job.enabled = false;
	logger.info({ jobName: name }, "Scheduled job stopped");
	return true;
}

/**
 * Start a previously stopped job.
 */
export function startJob(name: string): boolean {
	const job = scheduledJobs.get(name);
	if (!job) {
		return false;
	}

	job.cron.resume();
	job.enabled = true;
	logger.info({ jobName: name }, "Scheduled job started");
	return true;
}

/**
 * Trigger a job immediately (manual run).
 */
export async function triggerJob(name: string): Promise<boolean> {
	const job = scheduledJobs.get(name);
	if (!job) {
		return false;
	}

	logger.info({ jobName: name }, "Manually triggering job");
	await job.cron.trigger();
	return true;
}

/**
 * Get status of all registered jobs.
 */
export function getJobStatuses(): Array<{
	name: string;
	enabled: boolean;
	nextRun: string | null;
	previousRun: string | null;
}> {
	return Array.from(scheduledJobs.values()).map((job) => ({
		name: job.name,
		enabled: job.enabled,
		nextRun: job.cron.nextRun()?.toISOString() ?? null,
		previousRun: job.cron.previousRun()?.toISOString() ?? null,
	}));
}

/**
 * Stop all scheduled jobs (for graceful shutdown).
 */
export function stopAllJobs(): void {
	for (const job of scheduledJobs.values()) {
		job.cron.stop();
		job.enabled = false;
	}
	logger.info({ count: scheduledJobs.size }, "All scheduled jobs stopped");
}

/**
 * Get a specific job's next run time.
 */
export function getNextRunTime(name: string): Date | null {
	const job = scheduledJobs.get(name);
	return job?.cron.nextRun() ?? null;
}
