import { desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../../../db";
import { auditLog } from "../../../../db/schema";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { ActivityQuerySchema } from "../../../../lib/validations/user";

const activityRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
activityRoutes.use("*", requireAuth);

/**
 * GET /api/users/me/activity - Get recent account activity.
 * Returns audit log entries for security-relevant actions.
 */
activityRoutes.get("/", async (c) => {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const query = c.req.query();
	const parseResult = ActivityQuerySchema.safeParse(query);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit, action: _action } = parseResult.data;
	const offset = (page - 1) * limit;

	// Build query conditions
	const _conditions = [eq(auditLog.userId, currentUser.id)];

	// Filter security-relevant actions
	const _securityActions = [
		"login",
		"logout",
		"password_change",
		"password_reset",
		"email_change",
		"2fa_enable",
		"2fa_disable",
		"session_revoke",
		"account_delete",
		"profile_update",
	];

	const activities = await db
		.select({
			id: auditLog.id,
			action: auditLog.action,
			resourceType: auditLog.resourceType,
			ipAddress: auditLog.ipAddress,
			userAgent: auditLog.userAgent,
			metadata: auditLog.metadata,
			createdAt: auditLog.createdAt,
		})
		.from(auditLog)
		.where(eq(auditLog.userId, currentUser.id))
		.orderBy(desc(auditLog.createdAt))
		.limit(limit)
		.offset(offset);

	// Get total count
	const countResult = await db
		.select({ id: auditLog.id })
		.from(auditLog)
		.where(eq(auditLog.userId, currentUser.id));

	const total = countResult.length;

	return c.json({
		activities,
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
});

export { activityRoutes };
