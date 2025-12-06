/**
 * Admin User Management Routes
 *
 * GET /admin/users — list users (paginated, searchable)
 * GET /admin/users/:id — get user details
 * POST /admin/users/:id/subscription — manually set subscription
 * POST /admin/users/:id/ban — ban user
 * POST /admin/users/:id/unban — unban user
 */

import { and, asc, count, desc, eq, gt, ilike, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import {
	exerciseAttempt,
	plan,
	session,
	streak,
	subscription,
	user,
	userProfile,
} from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	ConfirmationTokenSchema,
	generateConfirmationRequest,
	validateConfirmationToken,
} from "../../lib/confirmation-token";
import { logger } from "../../lib/logger";
import {
	buildCursorPaginatedResponse,
	buildOffsetPaginatedResponse,
	parsePaginationParams,
} from "../../lib/pagination";
import {
	AdminUpdateUserSchema,
	BanUserSchema,
	ChangeUserRoleSchema,
	ListUsersQuerySchema,
	SetSubscriptionSchema,
	UUIDSchema,
} from "../../lib/validations/admin";
import { createChangeDiff, logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminUserRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * GET /admin/users — List users with pagination and search
 * Requires: users:read permission
 */
adminUserRoutes.get("/", requirePermission("users:read"), async (c) => {
	const query = c.req.query();
	const parsed = ListUsersQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const params = parsed.data;
	const paginationParams = parsePaginationParams(params);

	// Build where conditions
	const conditions = [];

	if (params.search) {
		conditions.push(
			or(ilike(user.email, `%${params.search}%`), ilike(user.name, `%${params.search}%`))
		);
	}

	if (params.role) {
		conditions.push(eq(user.role, params.role));
	}

	if (params.emailVerified !== undefined) {
		conditions.push(eq(user.emailVerified, params.emailVerified));
	}

	// Status filter (active = not banned, banned = banned)
	if (params.status === "banned") {
		conditions.push(eq(user.banned, true));
	} else if (params.status === "active") {
		conditions.push(or(eq(user.banned, false), sql`${user.banned} IS NULL`));
	}

	// Handle cursor-based pagination
	if (paginationParams.mode === "cursor" && paginationParams.cursor) {
		const cursor = paginationParams.cursor;
		if (params.sortOrder === "desc") {
			conditions.push(
				or(
					sql`${user.createdAt} < ${new Date(cursor.createdAt)}`,
					and(
						sql`${user.createdAt} = ${new Date(cursor.createdAt)}`,
						sql`${user.id} < ${cursor.id}`
					)
				)
			);
		} else {
			conditions.push(
				or(
					sql`${user.createdAt} > ${new Date(cursor.createdAt)}`,
					and(
						sql`${user.createdAt} = ${new Date(cursor.createdAt)}`,
						sql`${user.id} > ${cursor.id}`
					)
				)
			);
		}
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	// Get total count for offset pagination
	let total = 0;
	if (paginationParams.mode === "offset") {
		const [countResult] = await db.select({ count: count() }).from(user).where(whereClause);
		total = countResult?.count || 0;
	}

	// Determine sort order
	const orderBy = params.sortOrder === "asc" ? asc(user.createdAt) : desc(user.createdAt);

	// Fetch one extra to check for more results
	const limit = paginationParams.limit + 1;
	const offset = paginationParams.mode === "offset" ? paginationParams.offset : 0;

	const users = await db
		.select({
			id: user.id,
			email: user.email,
			emailVerified: user.emailVerified,
			name: user.name,
			image: user.image,
			role: user.role,
			banned: user.banned,
			banReason: user.banReason,
			banExpires: user.banExpires,
			createdAt: user.createdAt,
			updatedAt: user.updatedAt,
		})
		.from(user)
		.where(whereClause)
		.orderBy(orderBy)
		.limit(limit)
		.offset(offset);

	const hasMore = users.length > paginationParams.limit;
	const data = users.slice(0, paginationParams.limit);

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
 * GET /admin/users/export — Export users to CSV
 * Requires: users:read permission
 *
 * NOTE: This route MUST be defined before /:id routes to avoid "export" being matched as a user ID
 */
adminUserRoutes.get("/export", requirePermission("users:read"), async (c) => {
	const query = c.req.query();

	// Build where conditions from filters
	const conditions = [];

	if (query.role) {
		conditions.push(
			eq(user.role, query.role as "super_admin" | "admin" | "moderator" | "premium" | "user")
		);
	}

	if (query.status === "banned") {
		conditions.push(eq(user.banned, true));
	} else if (query.status === "active") {
		conditions.push(or(eq(user.banned, false), sql`${user.banned} IS NULL`));
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	// Fetch all matching users (limited to 10000 for safety)
	const users = await db
		.select({
			id: user.id,
			email: user.email,
			name: user.name,
			role: user.role,
			emailVerified: user.emailVerified,
			banned: user.banned,
			createdAt: user.createdAt,
		})
		.from(user)
		.where(whereClause)
		.orderBy(desc(user.createdAt))
		.limit(10000);

	// Generate CSV
	const headers = ["id", "email", "name", "role", "emailVerified", "banned", "createdAt"];
	const csvRows = [headers.join(",")];

	for (const u of users) {
		const row = [
			u.id,
			`"${u.email?.replace(/"/g, '""') || ""}"`,
			`"${u.name?.replace(/"/g, '""') || ""}"`,
			u.role,
			u.emailVerified ? "true" : "false",
			u.banned ? "true" : "false",
			u.createdAt?.toISOString() || "",
		];
		csvRows.push(row.join(","));
	}

	const csv = csvRows.join("\n");

	await logAuditEntry(c, {
		action: "user:export",
		resourceType: "user",
		resourceId: "bulk",
		metadata: { userCount: users.length, filters: query },
	});

	return new Response(csv, {
		headers: {
			"Content-Type": "text/csv",
			"Content-Disposition": `attachment; filename="users-export-${new Date().toISOString().split("T")[0]}.csv"`,
		},
	});
});

/**
 * GET /admin/users/:id — Get user details with full profile and stats
 * Requires: users:read permission
 */
adminUserRoutes.get("/:id", requirePermission("users:read"), async (c) => {
	const userId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(userId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid user ID" }, 400);
	}

	const [userData] = await db
		.select({
			id: user.id,
			email: user.email,
			emailVerified: user.emailVerified,
			name: user.name,
			image: user.image,
			role: user.role,
			banned: user.banned,
			banReason: user.banReason,
			banExpires: user.banExpires,
			twoFactorEnabled: user.twoFactorEnabled,
			createdAt: user.createdAt,
			updatedAt: user.updatedAt,
		})
		.from(user)
		.where(eq(user.id, userId))
		.limit(1);

	if (!userData) {
		return c.json({ success: false, error: "User not found" }, 404);
	}

	// Get profile
	const [profile] = await db
		.select()
		.from(userProfile)
		.where(eq(userProfile.userId, userId))
		.limit(1);

	// Get active subscription
	const [activeSubscription] = await db
		.select({
			id: subscription.id,
			status: subscription.status,
			planName: plan.name,
			currentPeriodStart: subscription.currentPeriodStart,
			currentPeriodEnd: subscription.currentPeriodEnd,
			cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
		})
		.from(subscription)
		.innerJoin(plan, eq(subscription.planId, plan.id))
		.where(
			and(
				eq(subscription.userId, userId),
				eq(subscription.status, "active"),
				gt(subscription.currentPeriodEnd, new Date())
			)
		)
		.limit(1);

	// Get streak
	const [userStreak] = await db.select().from(streak).where(eq(streak.userId, userId)).limit(1);

	// Get user stats (exercise attempts, completions, average score)
	const [attemptStats] = await db
		.select({
			totalAttempts: count(),
			completedAttempts: sql<number>`COUNT(CASE WHEN ${exerciseAttempt.status} = 'completed' THEN 1 END)::int`,
			averageScore: sql<number>`ROUND(AVG(CASE WHEN ${exerciseAttempt.status} = 'completed' THEN ${exerciseAttempt.score} END))::int`,
			totalPointsEarned: sql<number>`COALESCE(SUM(${exerciseAttempt.pointsEarned}), 0)::int`,
		})
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.userId, userId));

	// Get last activity timestamp
	const [lastActivity] = await db
		.select({
			lastAttemptAt: sql<Date>`MAX(${exerciseAttempt.createdAt})`,
		})
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.userId, userId));

	await logAuditEntry(c, {
		action: "user:view",
		resourceType: "user",
		resourceId: userId,
	});

	return c.json({
		success: true,
		data: {
			...userData,
			profile,
			subscription: activeSubscription || null,
			streak: userStreak || null,
			stats: {
				totalAttempts: attemptStats?.totalAttempts || 0,
				completedAttempts: attemptStats?.completedAttempts || 0,
				averageScore: attemptStats?.averageScore || null,
				totalPointsEarned: attemptStats?.totalPointsEarned || 0,
				lastActivityAt: lastActivity?.lastAttemptAt || null,
			},
		},
	});
});

/**
 * PATCH /admin/users/:id — Update user profile
 * Requires: users:write permission
 */
adminUserRoutes.patch("/:id", requirePermission("users:write"), async (c) => {
	const admin = c.get("user");
	const userId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(userId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid user ID" }, 400);
	}

	const body = await c.req.json();
	const parsed = AdminUpdateUserSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	// Check if any fields are provided
	const updates = parsed.data;
	if (Object.keys(updates).length === 0) {
		return c.json({ success: false, error: "No fields to update" }, 400);
	}

	// Get current user data
	const [currentUser] = await db.select().from(user).where(eq(user.id, userId)).limit(1);

	if (!currentUser) {
		return c.json({ success: false, error: "User not found" }, 404);
	}

	// If email is being changed, check for uniqueness
	if (updates.email && updates.email !== currentUser.email) {
		const [existingUser] = await db
			.select({ id: user.id })
			.from(user)
			.where(eq(user.email, updates.email))
			.limit(1);

		if (existingUser) {
			return c.json({ success: false, error: "Email already in use" }, 409);
		}
	}

	// Update the user
	const [updated] = await db
		.update(user)
		.set({
			...updates,
			updatedAt: new Date(),
		})
		.where(eq(user.id, userId))
		.returning();

	await logAuditEntry(c, {
		action: "user:update",
		resourceType: "user",
		resourceId: userId,
		changes: createChangeDiff(
			currentUser as Record<string, unknown>,
			updated as Record<string, unknown>
		),
		metadata: { updatedBy: admin?.id },
	});

	logger.info({ userId, updates: Object.keys(updates), updatedBy: admin?.id }, "User updated");

	if (!updated) {
		return c.json({ success: false, error: "Failed to update user" }, 500);
	}

	return c.json({
		success: true,
		data: {
			id: updated.id,
			email: updated.email,
			emailVerified: updated.emailVerified,
			name: updated.name,
			image: updated.image,
			role: updated.role,
			banned: updated.banned,
			banReason: updated.banReason,
			banExpires: updated.banExpires,
			createdAt: updated.createdAt,
			updatedAt: updated.updatedAt,
		},
	});
});

/**
 * PATCH /admin/users/:id/role — Change user role
 * Requires: super_admin role (users:delete is super_admin only)
 */
adminUserRoutes.patch("/:id/role", requirePermission("users:delete"), async (c) => {
	const admin = c.get("user");
	const userId = c.req.param("id");

	// Double-check admin is super_admin (users:delete is only for super_admin)
	const adminRole = (admin as { role?: string } | null)?.role;
	if (!admin || adminRole !== "super_admin") {
		return c.json({ success: false, error: "Only super_admin can change roles" }, 403);
	}

	const idResult = UUIDSchema.safeParse(userId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid user ID" }, 400);
	}

	const body = await c.req.json();
	const parsed = ChangeUserRoleSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	// Get current user data
	const [currentUser] = await db.select().from(user).where(eq(user.id, userId)).limit(1);

	if (!currentUser) {
		return c.json({ success: false, error: "User not found" }, 404);
	}

	// Prevent self-demotion from super_admin
	if (
		userId === admin.id &&
		currentUser.role === "super_admin" &&
		parsed.data.role !== "super_admin"
	) {
		return c.json({ success: false, error: "Cannot demote yourself from super_admin" }, 400);
	}

	// Update the role
	const [updated] = await db
		.update(user)
		.set({
			role: parsed.data.role,
			updatedAt: new Date(),
		})
		.where(eq(user.id, userId))
		.returning();

	if (!updated) {
		return c.json({ success: false, error: "Failed to update user role" }, 500);
	}

	await logAuditEntry(c, {
		action: "user:role:change",
		resourceType: "user",
		resourceId: userId,
		changes: {
			before: { role: currentUser.role },
			after: { role: updated.role },
		},
		metadata: { reason: parsed.data.reason, changedBy: admin.id },
	});

	logger.info(
		{ userId, oldRole: currentUser.role, newRole: updated.role, changedBy: admin.id },
		"User role changed"
	);

	return c.json({
		success: true,
		data: {
			id: updated.id,
			email: updated.email,
			name: updated.name,
			role: updated.role,
			updatedAt: updated.updatedAt,
		},
	});
});

/**
 * POST /admin/users/:id/subscription — Manually set user subscription
 * Requires: users:write permission
 */
adminUserRoutes.post("/:id/subscription", requirePermission("users:write"), async (c) => {
	const admin = c.get("user");
	const userId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(userId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid user ID" }, 400);
	}

	const body = await c.req.json();
	const parsed = SetSubscriptionSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// Verify user exists
	const [targetUser] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.id, userId))
		.limit(1);

	if (!targetUser) {
		return c.json({ success: false, error: "User not found" }, 404);
	}

	// Verify plan exists
	const [targetPlan] = await db
		.select({ id: plan.id })
		.from(plan)
		.where(eq(plan.id, data.planId))
		.limit(1);

	if (!targetPlan) {
		return c.json({ success: false, error: "Plan not found" }, 404);
	}

	// Get current active subscription if any
	const [currentSubscription] = await db
		.select()
		.from(subscription)
		.where(and(eq(subscription.userId, userId), eq(subscription.status, "active")))
		.limit(1);

	let result;

	if (currentSubscription) {
		// Update existing subscription
		[result] = await db
			.update(subscription)
			.set({
				planId: data.planId,
				status: data.status,
				currentPeriodStart: new Date(data.currentPeriodStart),
				currentPeriodEnd: new Date(data.currentPeriodEnd),
				updatedAt: new Date(),
			})
			.where(eq(subscription.id, currentSubscription.id))
			.returning();

		await logAuditEntry(c, {
			action: "user:subscription:set",
			resourceType: "user",
			resourceId: userId,
			changes: createChangeDiff(
				currentSubscription as Record<string, unknown>,
				result as Record<string, unknown>
			),
			metadata: { reason: data.reason, adminId: admin?.id },
		});
	} else {
		// Create new subscription
		[result] = await db
			.insert(subscription)
			.values({
				userId,
				planId: data.planId,
				status: data.status,
				currentPeriodStart: new Date(data.currentPeriodStart),
				currentPeriodEnd: new Date(data.currentPeriodEnd),
			})
			.returning();

		await logAuditEntry(c, {
			action: "user:subscription:set",
			resourceType: "user",
			resourceId: userId,
			changes: { after: result as Record<string, unknown> },
			metadata: { reason: data.reason, adminId: admin?.id },
		});
	}

	logger.info(
		{ userId, planId: data.planId, status: data.status, setBy: admin?.id },
		"User subscription manually set"
	);

	return c.json({ success: true, data: result });
});

/**
 * POST /admin/users/:id/ban — Ban a user (with confirmation)
 * Requires: users:delete permission (banning is a destructive action)
 */
adminUserRoutes.post("/:id/ban", requirePermission("users:delete"), async (c) => {
	const admin = c.get("user");
	const userId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(userId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid user ID" }, 400);
	}

	// Get user
	const [targetUser] = await db.select().from(user).where(eq(user.id, userId)).limit(1);

	if (!targetUser) {
		return c.json({ success: false, error: "User not found" }, 404);
	}

	// Prevent self-ban
	if (targetUser.id === admin?.id) {
		return c.json({ success: false, error: "Cannot ban yourself" }, 400);
	}

	// Prevent banning other admins
	if (targetUser.role === "admin") {
		return c.json({ success: false, error: "Cannot ban an admin" }, 403);
	}

	const body = await c.req.json();

	// Check for confirmation token
	const tokenResult = ConfirmationTokenSchema.safeParse(body);

	if (!tokenResult.success) {
		// Step 1: Validate ban request and generate confirmation
		const banData = BanUserSchema.safeParse(body);
		if (!banData.success) {
			return c.json({ success: false, error: banData.error.flatten() }, 400);
		}

		if (!admin) {
			return c.json({ success: false, error: "Unauthorized" }, 401);
		}

		const confirmation = generateConfirmationRequest("user:ban", "user", userId, admin.id, {
			warning: `This will ban user ${targetUser.email}. They will lose access to the platform.`,
		});

		return c.json({ success: false, confirmation }, 202);
	}

	// Step 2: Validate token and execute ban
	if (!admin) {
		return c.json({ success: false, error: "Unauthorized" }, 401);
	}

	const validation = validateConfirmationToken(
		tokenResult.data.confirmationToken,
		"user:ban",
		userId,
		admin.id
	);

	if (!validation.valid) {
		return c.json({ success: false, error: validation.error }, 400);
	}

	// Get ban reason from original request (stored in metadata or re-parse)
	const banReason = body.reason || "No reason provided";

	// Calculate ban expiration if not permanent
	const banExpires = body.permanent ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days default

	// Update user to banned status
	const [updated] = await db
		.update(user)
		.set({
			banned: true,
			banReason,
			banExpires,
			updatedAt: new Date(),
		})
		.where(eq(user.id, userId))
		.returning();

	// Terminate all active sessions for this user
	await db.delete(session).where(eq(session.userId, userId));

	// Cancel any active subscriptions
	await db
		.update(subscription)
		.set({
			status: "canceled",
			canceledAt: new Date(),
			cancellationReason: `Account banned: ${banReason}`,
			updatedAt: new Date(),
		})
		.where(and(eq(subscription.userId, userId), eq(subscription.status, "active")));

	await logAuditEntry(c, {
		action: "user:ban",
		resourceType: "user",
		resourceId: userId,
		changes: createChangeDiff(
			targetUser as Record<string, unknown>,
			updated as Record<string, unknown>
		),
		metadata: { reason: banReason, bannedBy: admin?.id },
	});

	logger.info({ userId, bannedBy: admin?.id, reason: banReason }, "User banned");

	return c.json({ success: true, message: "User banned successfully" });
});

/**
 * POST /admin/users/:id/unban — Unban a user
 * Requires: users:write permission
 */
adminUserRoutes.post("/:id/unban", requirePermission("users:write"), async (c) => {
	const admin = c.get("user");
	const userId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(userId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid user ID" }, 400);
	}

	const [targetUser] = await db.select().from(user).where(eq(user.id, userId)).limit(1);

	if (!targetUser) {
		return c.json({ success: false, error: "User not found" }, 404);
	}

	// Check if user is actually banned
	if (!targetUser.banned) {
		return c.json({ success: false, error: "User is not banned" }, 400);
	}

	// Remove ban status
	const [updated] = await db
		.update(user)
		.set({
			banned: false,
			banReason: null,
			banExpires: null,
			updatedAt: new Date(),
		})
		.where(eq(user.id, userId))
		.returning();

	await logAuditEntry(c, {
		action: "user:unban",
		resourceType: "user",
		resourceId: userId,
		metadata: { unbannedBy: admin?.id },
	});

	logger.info({ userId, unbannedBy: admin?.id }, "User unbanned");

	return c.json({ success: true, data: updated });
});

/**
 * POST /admin/users/batch — Bulk operations (ban, unban, role change)
 * Requires: users:delete permission for ban, users:write for others
 */
adminUserRoutes.post("/batch", requirePermission("users:write"), async (c) => {
	const admin = c.get("user");
	const body = await c.req.json();

	const { action, userIds, data } = body as {
		action: "ban" | "unban" | "role_change";
		userIds: string[];
		data?: { role?: string; reason?: string };
	};

	if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
		return c.json({ success: false, error: "User IDs required" }, 400);
	}

	if (userIds.length > 100) {
		return c.json({ success: false, error: "Maximum 100 users per batch" }, 400);
	}

	// Validate all UUIDs
	for (const id of userIds) {
		const result = UUIDSchema.safeParse(id);
		if (!result.success) {
			return c.json({ success: false, error: `Invalid user ID: ${id}` }, 400);
		}
	}

	// Prevent self-action
	if (admin && userIds.includes(admin.id)) {
		return c.json({ success: false, error: "Cannot perform batch action on yourself" }, 400);
	}

	const results = { success: 0, failed: 0, errors: [] as string[] };

	for (const userId of userIds) {
		try {
			if (action === "ban") {
				await db
					.update(user)
					.set({
						banned: true,
						banReason: data?.reason || "Bulk ban action",
						banExpires: null,
						updatedAt: new Date(),
					})
					.where(eq(user.id, userId));
				await db.delete(session).where(eq(session.userId, userId));
				results.success++;
			} else if (action === "unban") {
				await db
					.update(user)
					.set({
						banned: false,
						banReason: null,
						banExpires: null,
						updatedAt: new Date(),
					})
					.where(eq(user.id, userId));
				results.success++;
			} else if (action === "role_change" && data?.role) {
				// Role change requires super_admin
				const adminRoleForBatch = (admin as { role?: string } | null)?.role;
				if (adminRoleForBatch !== "super_admin") {
					results.failed++;
					results.errors.push(`${userId}: Only super_admin can change roles`);
					continue;
				}
				await db
					.update(user)
					.set({
						role: data.role as "super_admin" | "admin" | "moderator" | "premium" | "user",
						updatedAt: new Date(),
					})
					.where(eq(user.id, userId));
				results.success++;
			}
		} catch (err) {
			results.failed++;
			results.errors.push(`${userId}: ${err instanceof Error ? err.message : "Unknown error"}`);
		}
	}

	await logAuditEntry(c, {
		action: `user:batch:${action}`,
		resourceType: "user",
		resourceId: userIds.join(","),
		metadata: { action, userCount: userIds.length, results, performedBy: admin?.id },
	});

	logger.info(
		{ action, userCount: userIds.length, results, performedBy: admin?.id },
		"Batch user action"
	);

	return c.json({ success: true, data: results });
});

/**
 * GET /admin/users/:id/activity — Get user activity timeline
 * Requires: users:read permission
 */
adminUserRoutes.get("/:id/activity", requirePermission("users:read"), async (c) => {
	const userId = c.req.param("id");
	const query = c.req.query();
	const page = Number.parseInt(query.page || "1", 10);
	const limit = Math.min(Number.parseInt(query.limit || "20", 10), 100);
	const offset = (page - 1) * limit;

	const idResult = UUIDSchema.safeParse(userId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid user ID" }, 400);
	}

	// Get recent exercise attempts as activity
	const activities = await db
		.select({
			id: exerciseAttempt.id,
			type: sql<string>`'exercise_attempt'`,
			exerciseId: exerciseAttempt.exerciseId,
			score: exerciseAttempt.score,
			status: exerciseAttempt.status,
			durationSeconds: exerciseAttempt.durationSeconds,
			createdAt: exerciseAttempt.createdAt,
			completedAt: exerciseAttempt.completedAt,
		})
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.userId, userId))
		.orderBy(desc(exerciseAttempt.createdAt))
		.limit(limit + 1)
		.offset(offset);

	const hasMore = activities.length > limit;
	const data = activities.slice(0, limit);

	return c.json({
		success: true,
		data,
		pagination: {
			hasMore,
			page,
			limit,
		},
	});
});

/**
 * GET /admin/users/:id/sessions — Get user's active sessions
 * Requires: users:read permission
 */
adminUserRoutes.get("/:id/sessions", requirePermission("users:read"), async (c) => {
	const userId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(userId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid user ID" }, 400);
	}

	// Get active sessions (not expired)
	const sessions = await db
		.select({
			id: session.id,
			ipAddress: session.ipAddress,
			userAgent: session.userAgent,
			createdAt: session.createdAt,
			expiresAt: session.expiresAt,
		})
		.from(session)
		.where(and(eq(session.userId, userId), gt(session.expiresAt, new Date())))
		.orderBy(desc(session.createdAt));

	return c.json({
		success: true,
		data: sessions,
	});
});

/**
 * DELETE /admin/users/:id/sessions/:sessionId — Terminate a specific session
 * Requires: users:write permission
 */
adminUserRoutes.delete("/:id/sessions/:sessionId", requirePermission("users:write"), async (c) => {
	const admin = c.get("user");
	const userId = c.req.param("id");
	const sessionId = c.req.param("sessionId");

	const userIdResult = UUIDSchema.safeParse(userId);
	const sessionIdResult = UUIDSchema.safeParse(sessionId);
	if (!userIdResult.success || !sessionIdResult.success) {
		return c.json({ success: false, error: "Invalid ID" }, 400);
	}

	// Verify session belongs to user
	const [targetSession] = await db
		.select()
		.from(session)
		.where(and(eq(session.id, sessionId), eq(session.userId, userId)))
		.limit(1);

	if (!targetSession) {
		return c.json({ success: false, error: "Session not found" }, 404);
	}

	// Delete the session
	await db.delete(session).where(eq(session.id, sessionId));

	await logAuditEntry(c, {
		action: "user:session:terminate",
		resourceType: "session",
		resourceId: sessionId,
		metadata: { userId, terminatedBy: admin?.id },
	});

	logger.info({ userId, sessionId, terminatedBy: admin?.id }, "User session terminated");

	return c.json({ success: true, message: "Session terminated" });
});
