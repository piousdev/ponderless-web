/**
 * Admin Batch Job History Routes
 *
 * GET /admin/batch-jobs — list batch job runs
 * POST /admin/batch-jobs/run — manually trigger batch job
 *
 * Note: This is for viewing job history. The existing /admin/jobs routes handle
 * the scheduler management (start, stop, trigger).
 */

import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { batchJob } from "../../db/schema";
import { triggerJobManually } from "../../jobs";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logger } from "../../lib/logger";
import {
	buildCursorPaginatedResponse,
	buildOffsetPaginatedResponse,
	parsePaginationParams,
} from "../../lib/pagination";
import {
	ListBatchJobsQuerySchema,
	TriggerBatchJobSchema,
	UUIDSchema,
} from "../../lib/validations/admin";
import { logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminBatchJobRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * GET /admin/batch-jobs — List batch job run history
 * Requires: system:read permission
 */
adminBatchJobRoutes.get("/", requirePermission("system:read"), async (c) => {
	const query = c.req.query();
	const parsed = ListBatchJobsQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const params = parsed.data;
	const paginationParams = parsePaginationParams(params);

	// Build where conditions
	const conditions = [];

	if (params.jobType) {
		conditions.push(eq(batchJob.jobType, params.jobType));
	}

	if (params.status) {
		conditions.push(eq(batchJob.status, params.status));
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	// Get total count for offset pagination
	let total = 0;
	if (paginationParams.mode === "offset") {
		const [countResult] = await db.select({ count: count() }).from(batchJob).where(whereClause);
		total = countResult?.count || 0;
	}

	// Determine sort order
	const orderBy = params.sortOrder === "asc" ? asc(batchJob.startedAt) : desc(batchJob.startedAt);

	const limit = paginationParams.limit + 1;
	const offset = paginationParams.mode === "offset" ? paginationParams.offset : 0;

	const jobs = await db
		.select()
		.from(batchJob)
		.where(whereClause)
		.orderBy(orderBy)
		.limit(limit)
		.offset(offset);

	const hasMore = jobs.length > paginationParams.limit;
	const data = jobs.slice(0, paginationParams.limit);

	// Calculate summary stats
	const [stats] = await db
		.select({
			total: count(),
			running: sql<number>`SUM(CASE WHEN ${batchJob.status} = 'running' THEN 1 ELSE 0 END)`,
			completed: sql<number>`SUM(CASE WHEN ${batchJob.status} = 'completed' THEN 1 ELSE 0 END)`,
			failed: sql<number>`SUM(CASE WHEN ${batchJob.status} = 'failed' THEN 1 ELSE 0 END)`,
		})
		.from(batchJob);

	if (paginationParams.mode === "cursor") {
		return c.json({
			success: true,
			...buildCursorPaginatedResponse(
				data.map((j) => ({ ...j, createdAt: j.createdAt })),
				paginationParams.limit,
				hasMore
			),
			summary: stats,
		});
	}

	return c.json({
		success: true,
		...buildOffsetPaginatedResponse(data, total, paginationParams.limit, offset),
		summary: stats,
	});
});

/**
 * GET /admin/batch-jobs/:id — Get a specific batch job run
 * Requires: system:read permission
 */
adminBatchJobRoutes.get("/:id", requirePermission("system:read"), async (c) => {
	const jobId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(jobId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid job ID" }, 400);
	}

	const [job] = await db.select().from(batchJob).where(eq(batchJob.id, jobId)).limit(1);

	if (!job) {
		return c.json({ success: false, error: "Batch job not found" }, 404);
	}

	return c.json({ success: true, data: job });
});

/**
 * POST /admin/batch-jobs/run — Manually trigger a batch job
 * Requires: system:write permission
 */
adminBatchJobRoutes.post("/run", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const body = await c.req.json();

	const parsed = TriggerBatchJobSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// Map job type to scheduler job name
	const jobNameMap: Record<string, string> = {
		daily_adaptation: "daily-batch",
		streak_update: "streak-update",
		summary_compute: "daily-batch",
		cleanup: "daily-batch",
	};

	const jobName = jobNameMap[data.jobType];
	if (!jobName) {
		return c.json({ success: false, error: "Unknown job type" }, 400);
	}

	logger.info(
		{ jobType: data.jobType, targetUserId: data.targetUserId, triggeredBy: admin?.id },
		"Admin manually triggering batch job"
	);

	const triggered = await triggerJobManually(jobName as "streak-update" | "daily-batch");

	if (!triggered) {
		return c.json({ success: false, error: "Failed to trigger job" }, 500);
	}

	await logAuditEntry(c, {
		action: "batch-job:trigger",
		resourceType: "batch-job",
		metadata: {
			jobType: data.jobType,
			targetUserId: data.targetUserId,
			triggeredBy: admin?.id,
		},
	});

	return c.json({
		success: true,
		message: `Job '${data.jobType}' triggered successfully`,
		triggeredAt: new Date().toISOString(),
		triggeredBy: admin?.id,
	});
});
