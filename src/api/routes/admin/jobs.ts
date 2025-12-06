/**
 * Admin Job Routes
 *
 * Admin-only routes for managing scheduled jobs:
 * - Get job statuses
 * - Manually trigger jobs
 * - Start/stop specific jobs
 */

import { Hono } from "hono";
import { z } from "zod";
import {
	getJobsStatus,
	runDailyBatchForUser,
	runStreakUpdateForUser,
	triggerJobManually,
} from "../../jobs";
import { getNextRunTime, startJob, stopJob } from "../../jobs/scheduler";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logger } from "../../lib/logger";
import { requirePermission } from "../../middleware/auth-guards";

export const adminJobRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * GET /api/admin/jobs
 * Get status of all scheduled jobs
 * Requires: system:read permission
 */
adminJobRoutes.get("/", requirePermission("system:read"), (c) => {
	const statuses = getJobsStatus();
	return c.json({
		success: true,
		jobs: statuses,
	});
});

/**
 * GET /api/admin/jobs/:jobName
 * Get detailed status of a specific job
 * Requires: system:read permission
 */
adminJobRoutes.get("/:jobName", requirePermission("system:read"), (c) => {
	const { jobName } = c.req.param();
	const statuses = getJobsStatus();
	const job = statuses.find((j) => j.name === jobName);

	if (!job) {
		return c.json(
			{
				success: false,
				error: "Job not found",
				availableJobs: statuses.map((j) => j.name),
			},
			404
		);
	}

	return c.json({
		success: true,
		job: {
			...job,
			nextRunTime: getNextRunTime(jobName)?.toISOString() ?? null,
		},
	});
});

/**
 * POST /api/admin/jobs/:jobName/trigger
 * Manually trigger a specific job
 * Requires: system:write permission
 */
adminJobRoutes.post("/:jobName/trigger", requirePermission("system:write"), async (c) => {
	const { jobName } = c.req.param();
	const user = c.get("user");

	// Validate job name
	if (jobName !== "streak-update" && jobName !== "daily-batch") {
		return c.json(
			{
				success: false,
				error: "Invalid job name",
				validJobs: ["streak-update", "daily-batch"],
			},
			400
		);
	}

	logger.info({ jobName, triggeredBy: user?.id }, "Admin manually triggering job");

	const triggered = await triggerJobManually(jobName);

	if (!triggered) {
		return c.json(
			{
				success: false,
				error: "Failed to trigger job",
			},
			500
		);
	}

	return c.json({
		success: true,
		message: `Job '${jobName}' triggered successfully`,
		triggeredAt: new Date().toISOString(),
		triggeredBy: user?.id,
	});
});

/**
 * POST /api/admin/jobs/:jobName/stop
 * Stop a specific scheduled job
 * Requires: system:write permission
 */
adminJobRoutes.post("/:jobName/stop", requirePermission("system:write"), (c) => {
	const { jobName } = c.req.param();
	const user = c.get("user");

	const stopped = stopJob(jobName);

	if (!stopped) {
		return c.json(
			{
				success: false,
				error: "Job not found or already stopped",
			},
			404
		);
	}

	logger.info({ jobName, stoppedBy: user?.id }, "Admin stopped scheduled job");

	return c.json({
		success: true,
		message: `Job '${jobName}' stopped successfully`,
	});
});

/**
 * POST /api/admin/jobs/:jobName/start
 * Start a previously stopped job
 * Requires: system:write permission
 */
adminJobRoutes.post("/:jobName/start", requirePermission("system:write"), (c) => {
	const { jobName } = c.req.param();
	const user = c.get("user");

	const started = startJob(jobName);

	if (!started) {
		return c.json(
			{
				success: false,
				error: "Job not found",
			},
			404
		);
	}

	logger.info({ jobName, startedBy: user?.id }, "Admin started scheduled job");

	return c.json({
		success: true,
		message: `Job '${jobName}' started successfully`,
		nextRun: getNextRunTime(jobName)?.toISOString() ?? null,
	});
});

// Schema for user-specific job runs
const UserJobSchema = z.object({
	userId: z.string().uuid(),
});

/**
 * POST /api/admin/jobs/daily-batch/user
 * Run daily batch for a specific user (testing/admin)
 * Requires: system:write permission
 */
adminJobRoutes.post("/daily-batch/user", requirePermission("system:write"), async (c) => {
	const body = await c.req.json();
	const { userId } = UserJobSchema.parse(body);
	const admin = c.get("user");

	logger.info({ userId, triggeredBy: admin?.id }, "Admin running daily batch for specific user");

	const result = await runDailyBatchForUser(userId);

	return c.json({
		success: result.success,
		userId,
		error: result.error,
		triggeredBy: admin?.id,
	});
});

/**
 * POST /api/admin/jobs/streak-update/user
 * Run streak update for a specific user (testing/admin)
 * Requires: system:write permission
 */
adminJobRoutes.post("/streak-update/user", requirePermission("system:write"), async (c) => {
	const body = await c.req.json();
	const { userId } = UserJobSchema.parse(body);
	const admin = c.get("user");

	logger.info({ userId, triggeredBy: admin?.id }, "Admin running streak update for specific user");

	const result = await runStreakUpdateForUser(userId);

	return c.json({
		success: result.success,
		userId,
		result: result.result,
		error: result.error,
		triggeredBy: admin?.id,
	});
});
