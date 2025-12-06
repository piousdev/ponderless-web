/**
 * Audit Logging Middleware
 *
 * Logs all admin actions with before/after changes for compliance and debugging.
 */

import type { Context, MiddlewareHandler, Next } from "hono";
import { db } from "../db";
import { auditLog } from "../db/schema";
import type { AuthVariables } from "../lib/auth/middleware";
import { logger } from "../lib/logger";

export type AuditAction =
	// Content Management
	| "exercise:create"
	| "exercise:update"
	| "exercise:delete"
	| "exercise:publish"
	| "exercise:duplicate"
	| "exercise:batch:delete"
	| "exercise:batch:activate"
	| "exercise:batch:deactivate"
	| "exercise:batch:move"
	| "module:create"
	| "module:update"
	| "module:delete"
	| "module:reorder"
	| "module:batch_activate"
	| "module:batch_deactivate"
	| "module:batch_delete"
	// AI Templates
	| "ai_template:create"
	| "ai_template:update"
	| "ai_template:delete"
	// User Management
	| "user:view"
	| "user:update"
	| "user:role:change"
	| "user:ban"
	| "user:unban"
	| "user:subscription:set"
	| "user:session:terminate"
	| "user:batch:ban"
	| "user:batch:unban"
	| "user:batch:role_change"
	| "user:export"
	// Feedback
	| "feedback:exercise:review"
	| "feedback:exercise:respond"
	| "feedback:exercise:batch:resolve"
	| "feedback:exercise:batch:dismiss"
	| "feedback:exercise:batch:mark_reviewed"
	| "feedback:exercise:batch:delete"
	| "feedback:app:update"
	| "feedback:app:respond"
	| "feedback:app:batch:resolve"
	| "feedback:app:batch:dismiss"
	| "feedback:app:batch:mark_reviewed"
	| "feedback:app:batch:delete"
	// System
	| "feature-flag:update"
	| "setting:update"
	| "batch-job:trigger"
	// Plans
	| "plan:create"
	| "plan:update"
	| "plan:delete";

export type ResourceType =
	| "exercise"
	| "module"
	| "ai_template"
	| "user"
	| "session"
	| "exercise-feedback"
	| "app-feedback"
	| "feature-flag"
	| "setting"
	| "batch-job"
	| "plan";

export interface AuditLogEntry {
	action: AuditAction;
	resourceType: ResourceType;
	resourceId?: string;
	changes?: {
		before?: Record<string, unknown>;
		after?: Record<string, unknown>;
	};
	metadata?: Record<string, unknown>;
}

/**
 * Helper to get IP address from request
 */
function getIpAddress(c: Context): string | undefined {
	const forwarded = c.req.header("x-forwarded-for");
	if (forwarded) {
		return forwarded.split(",")[0]?.trim();
	}
	return c.req.header("x-real-ip") || undefined;
}

/**
 * Log an audit entry to the database
 */
export async function logAuditEntry(
	c: Context<{ Variables: AuthVariables }>,
	entry: AuditLogEntry
): Promise<void> {
	const user = c.get("user");

	try {
		await db.insert(auditLog).values({
			userId: user?.id,
			actorType: user ? "user" : "system",
			action: entry.action,
			resourceType: entry.resourceType,
			resourceId: entry.resourceId,
			changes: entry.changes,
			metadata: entry.metadata,
			ipAddress: getIpAddress(c),
			userAgent: c.req.header("user-agent"),
		});

		logger.info(
			{
				action: entry.action,
				resourceType: entry.resourceType,
				resourceId: entry.resourceId,
				userId: user?.id,
			},
			"Audit log entry created"
		);
	} catch (error) {
		// Don't fail the request if audit logging fails, but log the error
		logger.error({ err: error, entry }, "Failed to create audit log entry");
	}
}

/**
 * Middleware that automatically logs admin route access.
 * Should be applied after auth middleware.
 */
export const auditLogMiddleware: MiddlewareHandler<{
	Variables: AuthVariables;
}> = async (c: Context, next: Next) => {
	// Store start time for performance tracking
	const startTime = Date.now();

	await next();

	// Only log successful mutations (POST, PATCH, DELETE)
	const method = c.req.method;
	if (method === "GET" || c.res.status >= 400) {
		return;
	}

	const duration = Date.now() - startTime;
	const user = c.get("user");

	logger.info(
		{
			method,
			path: c.req.path,
			userId: user?.id,
			status: c.res.status,
			durationMs: duration,
		},
		"Admin action completed"
	);
};

/**
 * Create a before/after diff for audit logging
 */
export function createChangeDiff<T extends Record<string, unknown>>(
	before: T | null | undefined,
	after: T | null | undefined
): { before?: Record<string, unknown>; after?: Record<string, unknown> } {
	const result: { before?: Record<string, unknown>; after?: Record<string, unknown> } = {};

	if (before) {
		// Only include fields that changed
		const beforeDiff: Record<string, unknown> = {};
		for (const key of Object.keys(before)) {
			if (after && before[key] !== after[key]) {
				beforeDiff[key] = before[key];
			}
		}
		if (Object.keys(beforeDiff).length > 0) {
			result.before = beforeDiff;
		}
	}

	if (after) {
		// Only include fields that changed
		const afterDiff: Record<string, unknown> = {};
		for (const key of Object.keys(after)) {
			if (!before || before[key] !== after[key]) {
				afterDiff[key] = after[key];
			}
		}
		if (Object.keys(afterDiff).length > 0) {
			result.after = afterDiff;
		}
	}

	return result;
}
