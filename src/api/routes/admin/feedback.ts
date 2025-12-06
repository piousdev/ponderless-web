/**
 * Admin Feedback Review Routes
 *
 * GET /admin/feedback/exercise — list exercise feedback (filterable)
 * PATCH /admin/feedback/exercise/:id — mark reviewed
 * GET /admin/feedback/app — list app feedback
 * PATCH /admin/feedback/app/:id — update status
 * POST /admin/feedback/:type/:id/respond — respond to feedback
 * POST /admin/feedback/batch — bulk operations
 * GET /admin/feedback/stats — feedback statistics
 */

import { and, asc, count, desc, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { appFeedback, exercise, exerciseFeedback, user } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logger } from "../../lib/logger";
import {
	buildCursorPaginatedResponse,
	buildOffsetPaginatedResponse,
	parsePaginationParams,
} from "../../lib/pagination";
import {
	FeedbackBatchSchema,
	FeedbackRespondSchema,
	FeedbackStatsQuerySchema,
	ListAppFeedbackQuerySchema,
	ListExerciseFeedbackQuerySchema,
	UpdateAppFeedbackSchema,
	UpdateExerciseFeedbackSchema,
	UUIDSchema,
} from "../../lib/validations/admin";
import { createChangeDiff, logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminFeedbackRoutes = new Hono<{ Variables: AuthVariables }>();

// ============================================================================
// Exercise Feedback Routes
// ============================================================================

/**
 * GET /admin/feedback/exercise — List exercise feedback
 * Requires: feedback:read permission
 */
adminFeedbackRoutes.get("/exercise", requirePermission("feedback:read"), async (c) => {
	const query = c.req.query();
	const parsed = ListExerciseFeedbackQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const params = parsed.data;
	const paginationParams = parsePaginationParams(params);

	// Build where conditions
	const conditions = [isNull(exerciseFeedback.deletedAt)];

	if (params.status) {
		conditions.push(eq(exerciseFeedback.status, params.status));
	}

	if (params.rating) {
		conditions.push(eq(exerciseFeedback.rating, params.rating));
	}

	if (params.exerciseId) {
		conditions.push(eq(exerciseFeedback.exerciseId, params.exerciseId));
	}

	if (params.userId) {
		conditions.push(eq(exerciseFeedback.userId, params.userId));
	}

	// Handle cursor-based pagination
	if (paginationParams.mode === "cursor" && paginationParams.cursor) {
		const cursor = paginationParams.cursor;
		if (params.sortOrder === "desc") {
			conditions.push(
				sql`(${exerciseFeedback.createdAt} < ${new Date(cursor.createdAt)} OR (${exerciseFeedback.createdAt} = ${new Date(cursor.createdAt)} AND ${exerciseFeedback.id} < ${cursor.id}))`
			);
		} else {
			conditions.push(
				sql`(${exerciseFeedback.createdAt} > ${new Date(cursor.createdAt)} OR (${exerciseFeedback.createdAt} = ${new Date(cursor.createdAt)} AND ${exerciseFeedback.id} > ${cursor.id}))`
			);
		}
	}

	const whereClause = and(...conditions);

	// Get total count for offset pagination
	let total = 0;
	if (paginationParams.mode === "offset") {
		const [countResult] = await db
			.select({ count: count() })
			.from(exerciseFeedback)
			.where(whereClause);
		total = countResult?.count || 0;
	}

	// Determine sort order
	const orderBy =
		params.sortOrder === "asc" ? asc(exerciseFeedback.createdAt) : desc(exerciseFeedback.createdAt);

	const limit = paginationParams.limit + 1;
	const offset = paginationParams.mode === "offset" ? paginationParams.offset : 0;

	const feedbackList = await db
		.select({
			id: exerciseFeedback.id,
			userId: exerciseFeedback.userId,
			exerciseId: exerciseFeedback.exerciseId,
			referenceId: exerciseFeedback.referenceId,
			rating: exerciseFeedback.rating,
			feedbackType: exerciseFeedback.feedbackType,
			comment: exerciseFeedback.comment,
			sentimentScore: exerciseFeedback.sentimentScore,
			status: exerciseFeedback.status,
			platform: exerciseFeedback.platform,
			reviewedAt: exerciseFeedback.reviewedAt,
			reviewedBy: exerciseFeedback.reviewedBy,
			createdAt: exerciseFeedback.createdAt,
			// Join data
			userEmail: user.email,
			userName: user.name,
			exerciseTitle: exercise.title,
		})
		.from(exerciseFeedback)
		.leftJoin(user, eq(exerciseFeedback.userId, user.id))
		.leftJoin(exercise, eq(exerciseFeedback.exerciseId, exercise.id))
		.where(whereClause)
		.orderBy(orderBy)
		.limit(limit)
		.offset(offset);

	const hasMore = feedbackList.length > paginationParams.limit;
	const data = feedbackList.slice(0, paginationParams.limit);

	if (paginationParams.mode === "cursor") {
		return c.json({
			success: true,
			...buildCursorPaginatedResponse(data, paginationParams.limit, hasMore),
		});
	}

	return c.json({
		success: true,
		...buildOffsetPaginatedResponse(data, total, paginationParams.limit, offset),
	});
});

/**
 * PATCH /admin/feedback/exercise/:id — Update exercise feedback status
 * Requires: feedback:write permission
 */
adminFeedbackRoutes.patch("/exercise/:id", requirePermission("feedback:write"), async (c) => {
	const admin = c.get("user");
	const feedbackId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(feedbackId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid feedback ID" }, 400);
	}

	const body = await c.req.json();
	const parsed = UpdateExerciseFeedbackSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// Get current feedback
	const [current] = await db
		.select()
		.from(exerciseFeedback)
		.where(eq(exerciseFeedback.id, feedbackId))
		.limit(1);

	if (!current) {
		return c.json({ success: false, error: "Feedback not found" }, 404);
	}

	// Update feedback
	const [updated] = await db
		.update(exerciseFeedback)
		.set({
			status: data.status,
			reviewNotes: data.reviewNotes,
			adminNotes: data.adminNotes,
			reviewedAt: new Date(),
			reviewedBy: admin?.id,
			updatedAt: new Date(),
		})
		.where(eq(exerciseFeedback.id, feedbackId))
		.returning();

	await logAuditEntry(c, {
		action: "feedback:exercise:review",
		resourceType: "exercise-feedback",
		resourceId: feedbackId,
		changes: createChangeDiff(
			current as Record<string, unknown>,
			updated as Record<string, unknown>
		),
	});

	logger.info(
		{ feedbackId, reviewedBy: admin?.id, status: data.status },
		"Exercise feedback reviewed"
	);

	return c.json({ success: true, data: updated });
});

// ============================================================================
// App Feedback Routes
// ============================================================================

/**
 * GET /admin/feedback/app — List app feedback
 * Requires: feedback:read permission
 */
adminFeedbackRoutes.get("/app", requirePermission("feedback:read"), async (c) => {
	const query = c.req.query();
	const parsed = ListAppFeedbackQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const params = parsed.data;
	const paginationParams = parsePaginationParams(params);

	// Build where conditions
	const conditions = [isNull(appFeedback.deletedAt)];

	if (params.status) {
		conditions.push(eq(appFeedback.status, params.status));
	}

	if (params.type) {
		conditions.push(eq(appFeedback.type, params.type));
	}

	if (params.priority) {
		conditions.push(eq(appFeedback.priority, params.priority));
	}

	// Handle cursor-based pagination
	if (paginationParams.mode === "cursor" && paginationParams.cursor) {
		const cursor = paginationParams.cursor;
		if (params.sortOrder === "desc") {
			conditions.push(
				sql`(${appFeedback.createdAt} < ${new Date(cursor.createdAt)} OR (${appFeedback.createdAt} = ${new Date(cursor.createdAt)} AND ${appFeedback.id} < ${cursor.id}))`
			);
		} else {
			conditions.push(
				sql`(${appFeedback.createdAt} > ${new Date(cursor.createdAt)} OR (${appFeedback.createdAt} = ${new Date(cursor.createdAt)} AND ${appFeedback.id} > ${cursor.id}))`
			);
		}
	}

	const whereClause = and(...conditions);

	// Get total count for offset pagination
	let total = 0;
	if (paginationParams.mode === "offset") {
		const [countResult] = await db.select({ count: count() }).from(appFeedback).where(whereClause);
		total = countResult?.count || 0;
	}

	// Determine sort order
	const orderBy =
		params.sortOrder === "asc" ? asc(appFeedback.createdAt) : desc(appFeedback.createdAt);

	const limit = paginationParams.limit + 1;
	const offset = paginationParams.mode === "offset" ? paginationParams.offset : 0;

	const feedbackList = await db
		.select({
			id: appFeedback.id,
			userId: appFeedback.userId,
			referenceId: appFeedback.referenceId,
			type: appFeedback.type,
			subject: appFeedback.subject,
			message: appFeedback.message,
			priority: appFeedback.priority,
			status: appFeedback.status,
			platform: appFeedback.platform,
			page: appFeedback.page,
			sentimentScore: appFeedback.sentimentScore,
			resolvedAt: appFeedback.resolvedAt,
			resolvedBy: appFeedback.resolvedBy,
			createdAt: appFeedback.createdAt,
			// Join data
			userEmail: user.email,
			userName: user.name,
		})
		.from(appFeedback)
		.leftJoin(user, eq(appFeedback.userId, user.id))
		.where(whereClause)
		.orderBy(orderBy)
		.limit(limit)
		.offset(offset);

	const hasMore = feedbackList.length > paginationParams.limit;
	const data = feedbackList.slice(0, paginationParams.limit);

	if (paginationParams.mode === "cursor") {
		return c.json({
			success: true,
			...buildCursorPaginatedResponse(data, paginationParams.limit, hasMore),
		});
	}

	return c.json({
		success: true,
		...buildOffsetPaginatedResponse(data, total, paginationParams.limit, offset),
	});
});

/**
 * PATCH /admin/feedback/app/:id — Update app feedback status
 * Requires: feedback:write permission
 */
adminFeedbackRoutes.patch("/app/:id", requirePermission("feedback:write"), async (c) => {
	const admin = c.get("user");
	const feedbackId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(feedbackId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid feedback ID" }, 400);
	}

	const body = await c.req.json();
	const parsed = UpdateAppFeedbackSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// Get current feedback
	const [current] = await db
		.select()
		.from(appFeedback)
		.where(eq(appFeedback.id, feedbackId))
		.limit(1);

	if (!current) {
		return c.json({ success: false, error: "Feedback not found" }, 404);
	}

	// Build update object
	const updateData: Record<string, unknown> = {
		status: data.status,
		adminNotes: data.adminNotes,
		updatedAt: new Date(),
	};

	if (data.priority) {
		updateData.priority = data.priority;
	}

	if (data.status === "resolved") {
		updateData.resolvedAt = new Date();
		updateData.resolvedBy = admin?.id;
		updateData.resolutionNotes = data.resolutionNotes;
	}

	const [updated] = await db
		.update(appFeedback)
		.set(updateData)
		.where(eq(appFeedback.id, feedbackId))
		.returning();

	await logAuditEntry(c, {
		action: "feedback:app:update",
		resourceType: "app-feedback",
		resourceId: feedbackId,
		changes: createChangeDiff(
			current as Record<string, unknown>,
			updated as Record<string, unknown>
		),
	});

	logger.info({ feedbackId, updatedBy: admin?.id, status: data.status }, "App feedback updated");

	return c.json({ success: true, data: updated });
});

// ============================================================================
// Respond to Feedback Routes
// ============================================================================

/**
 * POST /admin/feedback/:type/:id/respond — Respond to feedback
 * Requires: feedback:write permission
 * Saves admin response, optionally queues email notification, marks as resolved
 */
adminFeedbackRoutes.post("/:type/:id/respond", requirePermission("feedback:write"), async (c) => {
	const admin = c.get("user");
	const feedbackType = c.req.param("type");
	const feedbackId = c.req.param("id");

	// Validate type
	if (feedbackType !== "exercise" && feedbackType !== "app") {
		return c.json(
			{ success: false, error: "Invalid feedback type. Must be 'exercise' or 'app'" },
			400
		);
	}

	// Validate ID
	const idResult = UUIDSchema.safeParse(feedbackId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid feedback ID" }, 400);
	}

	// Validate body
	const body = await c.req.json();
	const parsed = FeedbackRespondSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { response, sendEmail } = parsed.data;

	if (feedbackType === "exercise") {
		// Get current feedback
		const [current] = await db
			.select()
			.from(exerciseFeedback)
			.where(eq(exerciseFeedback.id, feedbackId))
			.limit(1);

		if (!current) {
			return c.json({ success: false, error: "Feedback not found" }, 404);
		}

		// Update with response
		const [updated] = await db
			.update(exerciseFeedback)
			.set({
				status: "addressed",
				reviewNotes: response,
				reviewedAt: new Date(),
				reviewedBy: admin?.id,
				updatedAt: new Date(),
			})
			.where(eq(exerciseFeedback.id, feedbackId))
			.returning();

		// Log audit entry
		await logAuditEntry(c, {
			action: "feedback:exercise:respond",
			resourceType: "exercise-feedback",
			resourceId: feedbackId,
			changes: createChangeDiff(
				current as Record<string, unknown>,
				updated as Record<string, unknown>
			),
		});

		// TODO: Queue email notification if sendEmail is true
		if (sendEmail) {
			logger.info(
				{ feedbackId, userId: current.userId },
				"Email notification queued for exercise feedback response"
			);
			// Future: Add to email queue
		}

		logger.info({ feedbackId, respondedBy: admin?.id, sendEmail }, "Exercise feedback responded");

		return c.json({ success: true, data: updated });
	}

	// App feedback
	const [current] = await db
		.select()
		.from(appFeedback)
		.where(eq(appFeedback.id, feedbackId))
		.limit(1);

	if (!current) {
		return c.json({ success: false, error: "Feedback not found" }, 404);
	}

	// Update with response
	const [updated] = await db
		.update(appFeedback)
		.set({
			status: "resolved",
			resolutionNotes: response,
			resolvedAt: new Date(),
			resolvedBy: admin?.id,
			updatedAt: new Date(),
		})
		.where(eq(appFeedback.id, feedbackId))
		.returning();

	// Log audit entry
	await logAuditEntry(c, {
		action: "feedback:app:respond",
		resourceType: "app-feedback",
		resourceId: feedbackId,
		changes: createChangeDiff(
			current as Record<string, unknown>,
			updated as Record<string, unknown>
		),
	});

	// TODO: Queue email notification if sendEmail is true
	if (sendEmail && current.email) {
		logger.info(
			{ feedbackId, email: current.email },
			"Email notification queued for app feedback response"
		);
		// Future: Add to email queue
	}

	logger.info({ feedbackId, respondedBy: admin?.id, sendEmail }, "App feedback responded");

	return c.json({ success: true, data: updated });
});

// ============================================================================
// Batch Operations
// ============================================================================

/**
 * POST /admin/feedback/batch — Bulk operations on feedback
 * Requires: feedback:write permission
 * Supports: resolve, dismiss, mark_reviewed, delete
 */
adminFeedbackRoutes.post("/batch", requirePermission("feedback:write"), async (c) => {
	const admin = c.get("user");
	const body = await c.req.json();
	const parsed = FeedbackBatchSchema.safeParse(body);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { feedbackType, ids, action } = parsed.data;

	let updatedCount = 0;

	if (feedbackType === "exercise") {
		const updateData: Record<string, unknown> = {
			updatedAt: new Date(),
		};

		switch (action) {
			case "resolve":
				updateData.status = "addressed";
				updateData.reviewedAt = new Date();
				updateData.reviewedBy = admin?.id;
				break;
			case "dismiss":
				updateData.status = "dismissed";
				updateData.reviewedAt = new Date();
				updateData.reviewedBy = admin?.id;
				break;
			case "mark_reviewed":
				updateData.status = "reviewed";
				updateData.reviewedAt = new Date();
				updateData.reviewedBy = admin?.id;
				break;
			case "delete":
				updateData.deletedAt = new Date();
				break;
		}

		const result = await db
			.update(exerciseFeedback)
			.set(updateData)
			.where(and(inArray(exerciseFeedback.id, ids), isNull(exerciseFeedback.deletedAt)))
			.returning({ id: exerciseFeedback.id });

		updatedCount = result.length;

		// Log audit entry for batch operation
		await logAuditEntry(c, {
			action: `feedback:exercise:batch:${action}` as const,
			resourceType: "exercise-feedback",
			resourceId: "batch",
			metadata: { ids, action, count: updatedCount },
		});
	} else {
		// App feedback
		const updateData: Record<string, unknown> = {
			updatedAt: new Date(),
		};

		switch (action) {
			case "resolve":
				updateData.status = "resolved";
				updateData.resolvedAt = new Date();
				updateData.resolvedBy = admin?.id;
				break;
			case "dismiss":
				updateData.status = "wont_fix";
				break;
			case "mark_reviewed":
				updateData.status = "in_progress";
				break;
			case "delete":
				updateData.deletedAt = new Date();
				break;
		}

		const result = await db
			.update(appFeedback)
			.set(updateData)
			.where(and(inArray(appFeedback.id, ids), isNull(appFeedback.deletedAt)))
			.returning({ id: appFeedback.id });

		updatedCount = result.length;

		// Log audit entry for batch operation
		await logAuditEntry(c, {
			action: `feedback:app:batch:${action}` as const,
			resourceType: "app-feedback",
			resourceId: "batch",
			metadata: { ids, action, count: updatedCount },
		});
	}

	logger.info(
		{ feedbackType, action, ids: ids.length, updatedCount, performedBy: admin?.id },
		"Batch feedback operation completed"
	);

	return c.json({
		success: true,
		data: {
			requestedCount: ids.length,
			updatedCount,
		},
	});
});

// ============================================================================
// Feedback Statistics
// ============================================================================

/**
 * GET /admin/feedback/stats — Feedback statistics
 * Requires: feedback:read permission
 * Returns: metrics by type, status, time period
 */
adminFeedbackRoutes.get("/stats", requirePermission("feedback:read"), async (c) => {
	const query = c.req.query();
	const parsed = FeedbackStatsQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { from, to, groupBy } = parsed.data;

	// Build date conditions
	const exerciseConditions = [isNull(exerciseFeedback.deletedAt)];
	const appConditions = [isNull(appFeedback.deletedAt)];

	if (from) {
		exerciseConditions.push(gte(exerciseFeedback.createdAt, new Date(from)));
		appConditions.push(gte(appFeedback.createdAt, new Date(from)));
	}

	if (to) {
		exerciseConditions.push(lte(exerciseFeedback.createdAt, new Date(to)));
		appConditions.push(lte(appFeedback.createdAt, new Date(to)));
	}

	// Get exercise feedback stats
	const exerciseStats = await db
		.select({
			status: exerciseFeedback.status,
			count: count(),
		})
		.from(exerciseFeedback)
		.where(and(...exerciseConditions))
		.groupBy(exerciseFeedback.status);

	const exerciseRatingStats = await db
		.select({
			rating: exerciseFeedback.rating,
			count: count(),
		})
		.from(exerciseFeedback)
		.where(and(...exerciseConditions))
		.groupBy(exerciseFeedback.rating);

	// Get app feedback stats
	const appStats = await db
		.select({
			status: appFeedback.status,
			count: count(),
		})
		.from(appFeedback)
		.where(and(...appConditions))
		.groupBy(appFeedback.status);

	const appTypeStats = await db
		.select({
			type: appFeedback.type,
			count: count(),
		})
		.from(appFeedback)
		.where(and(...appConditions))
		.groupBy(appFeedback.type);

	const appPriorityStats = await db
		.select({
			priority: appFeedback.priority,
			count: count(),
		})
		.from(appFeedback)
		.where(and(...appConditions))
		.groupBy(appFeedback.priority);

	// Get time series data based on groupBy
	// Note: date_trunc requires a literal string for the interval, not a parameter
	// We validate groupBy and construct the SQL safely
	const validIntervals = ["day", "week", "month"] as const;
	const dateTruncInterval = validIntervals.includes(groupBy as (typeof validIntervals)[number])
		? groupBy
		: "month";

	// Build date_trunc expressions with literal interval (safe because we validate above)
	const exerciseDateTrunc = sql.raw(`date_trunc('${dateTruncInterval}', "created_at")`);
	const appDateTrunc = sql.raw(`date_trunc('${dateTruncInterval}', "created_at")`);

	const exerciseTimeSeries = await db
		.select({
			date: sql<string>`${exerciseDateTrunc}`,
			count: count(),
		})
		.from(exerciseFeedback)
		.where(and(...exerciseConditions))
		.groupBy(exerciseDateTrunc)
		.orderBy(exerciseDateTrunc);

	const appTimeSeries = await db
		.select({
			date: sql<string>`${appDateTrunc}`,
			count: count(),
		})
		.from(appFeedback)
		.where(and(...appConditions))
		.groupBy(appDateTrunc)
		.orderBy(appDateTrunc);

	// Calculate totals
	const exerciseTotal = exerciseStats.reduce((sum, s) => sum + s.count, 0);
	const appTotal = appStats.reduce((sum, s) => sum + s.count, 0);

	const exercisePending = exerciseStats.find((s) => s.status === "pending")?.count ?? 0;
	const appPending = appStats.find((s) => s.status === "new")?.count ?? 0;

	return c.json({
		success: true,
		data: {
			summary: {
				totalFeedback: exerciseTotal + appTotal,
				exerciseFeedback: exerciseTotal,
				appFeedback: appTotal,
				pendingReview: exercisePending + appPending,
			},
			exercise: {
				total: exerciseTotal,
				byStatus: Object.fromEntries(exerciseStats.map((s) => [s.status, s.count])),
				byRating: Object.fromEntries(exerciseRatingStats.map((s) => [s.rating, s.count])),
				timeSeries: exerciseTimeSeries,
			},
			app: {
				total: appTotal,
				byStatus: Object.fromEntries(appStats.map((s) => [s.status, s.count])),
				byType: Object.fromEntries(appTypeStats.map((s) => [s.type, s.count])),
				byPriority: Object.fromEntries(
					appPriorityStats.filter((s) => s.priority).map((s) => [s.priority, s.count])
				),
				timeSeries: appTimeSeries,
			},
		},
	});
});
