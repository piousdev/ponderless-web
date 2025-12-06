/**
 * Admin Audit Log Routes
 *
 * Routes for viewing the audit log.
 * Super admin only.
 */

import { and, count, desc, eq, gte, lte } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db";
import { auditLog, user } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requirePermission } from "../../middleware/auth-guards";

export const adminAuditLogRoutes = new Hono<{ Variables: AuthVariables }>();

const ListAuditLogsSchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(50),
	action: z.string().optional(),
	resourceType: z.string().optional(),
	userId: z.string().uuid().optional(),
	startDate: z.string().datetime().optional(),
	endDate: z.string().datetime().optional(),
});

/**
 * GET /api/admin/audit-log
 * List all audit log entries with filtering and pagination
 * Requires: system:read permission
 */
adminAuditLogRoutes.get("/", requirePermission("system:read"), async (c) => {
	const query = c.req.query();
	const { page, limit, action, resourceType, userId, startDate, endDate } =
		ListAuditLogsSchema.parse(query);

	const offset = (page - 1) * limit;

	// Build conditions
	const conditions = [];

	if (action) {
		conditions.push(eq(auditLog.action, action));
	}

	if (resourceType) {
		conditions.push(eq(auditLog.resourceType, resourceType));
	}

	if (userId) {
		conditions.push(eq(auditLog.userId, userId));
	}

	if (startDate) {
		conditions.push(gte(auditLog.createdAt, new Date(startDate)));
	}

	if (endDate) {
		conditions.push(lte(auditLog.createdAt, new Date(endDate)));
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	// Get entries with user info
	const entries = await db
		.select({
			id: auditLog.id,
			userId: auditLog.userId,
			actorType: auditLog.actorType,
			action: auditLog.action,
			resourceType: auditLog.resourceType,
			resourceId: auditLog.resourceId,
			changes: auditLog.changes,
			metadata: auditLog.metadata,
			ipAddress: auditLog.ipAddress,
			userAgent: auditLog.userAgent,
			createdAt: auditLog.createdAt,
			userName: user.name,
			userEmail: user.email,
		})
		.from(auditLog)
		.leftJoin(user, eq(auditLog.userId, user.id))
		.where(whereClause)
		.orderBy(desc(auditLog.createdAt))
		.limit(limit)
		.offset(offset);

	// Get total count
	const [{ total }] = await db.select({ total: count() }).from(auditLog).where(whereClause);

	return c.json({
		success: true,
		entries,
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
});

/**
 * GET /api/admin/audit-log/actions
 * Get list of distinct actions for filtering
 * Requires: system:read permission
 */
adminAuditLogRoutes.get("/actions", requirePermission("system:read"), async (c) => {
	const actions = await db
		.selectDistinct({ action: auditLog.action })
		.from(auditLog)
		.orderBy(auditLog.action);

	return c.json({
		success: true,
		actions: actions.map((a) => a.action),
	});
});

/**
 * GET /api/admin/audit-log/resource-types
 * Get list of distinct resource types for filtering
 * Requires: system:read permission
 */
adminAuditLogRoutes.get("/resource-types", requirePermission("system:read"), async (c) => {
	const resourceTypes = await db
		.selectDistinct({ resourceType: auditLog.resourceType })
		.from(auditLog)
		.orderBy(auditLog.resourceType);

	return c.json({
		success: true,
		resourceTypes: resourceTypes.map((r) => r.resourceType),
	});
});

/**
 * GET /api/admin/audit-log/stats
 * Get audit log statistics for the dashboard
 * Requires: system:read permission
 */
adminAuditLogRoutes.get("/stats", requirePermission("system:read"), async (c) => {
	const now = new Date();
	const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
	const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

	// Total entries
	const [{ total }] = await db.select({ total: count() }).from(auditLog);

	// Last 24 hours
	const [{ last24hCount }] = await db
		.select({ last24hCount: count() })
		.from(auditLog)
		.where(gte(auditLog.createdAt, last24h));

	// Last 7 days
	const [{ last7dCount }] = await db
		.select({ last7dCount: count() })
		.from(auditLog)
		.where(gte(auditLog.createdAt, last7d));

	// Actions by resource type
	const byResourceType = await db
		.select({
			resourceType: auditLog.resourceType,
			count: count(),
		})
		.from(auditLog)
		.groupBy(auditLog.resourceType)
		.orderBy(desc(count()));

	return c.json({
		success: true,
		stats: {
			total,
			last24h: last24hCount,
			last7d: last7dCount,
			byResourceType,
		},
	});
});

/**
 * GET /api/admin/audit-log/:id
 * Get a single audit log entry
 * Requires: system:read permission
 */
adminAuditLogRoutes.get("/:id", requirePermission("system:read"), async (c) => {
	const { id } = c.req.param();

	const [entry] = await db
		.select({
			id: auditLog.id,
			userId: auditLog.userId,
			actorType: auditLog.actorType,
			action: auditLog.action,
			resourceType: auditLog.resourceType,
			resourceId: auditLog.resourceId,
			changes: auditLog.changes,
			metadata: auditLog.metadata,
			ipAddress: auditLog.ipAddress,
			userAgent: auditLog.userAgent,
			createdAt: auditLog.createdAt,
			userName: user.name,
			userEmail: user.email,
		})
		.from(auditLog)
		.leftJoin(user, eq(auditLog.userId, user.id))
		.where(eq(auditLog.id, id))
		.limit(1);

	if (!entry) {
		return c.json({ success: false, error: "Audit log entry not found" }, 404);
	}

	return c.json({
		success: true,
		entry,
	});
});
