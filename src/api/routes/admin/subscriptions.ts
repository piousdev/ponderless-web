/**
 * Admin Subscription Routes
 *
 * Routes for managing user subscriptions.
 * - GET /admin/subscriptions — list all subscriptions (paginated, filterable)
 * - GET /admin/subscriptions/stats — subscription statistics
 * - GET /admin/subscriptions/:id — get subscription details
 * - POST /admin/subscriptions/:id/cancel — cancel subscription
 * - POST /admin/subscriptions/:id/resume — resume cancelled subscription
 * - POST /admin/subscriptions/:id/extend — extend subscription period
 */

import { and, count, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db";
import { plan, subscription, user } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminSubscriptionRoutes = new Hono<{ Variables: AuthVariables }>();

const ListSubscriptionsSchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(25),
	status: z.enum(["trialing", "active", "past_due", "paused", "canceled", "expired"]).optional(),
	planId: z.string().uuid().optional(),
	search: z.string().optional(),
	sortBy: z.enum(["createdAt", "currentPeriodEnd", "status"]).default("createdAt"),
	sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

/**
 * GET /admin/subscriptions
 * List all subscriptions with filtering and pagination
 * Requires: users:read permission
 */
adminSubscriptionRoutes.get("/", requirePermission("users:read"), async (c) => {
	const query = c.req.query();
	const { page, limit, status, planId, search, sortBy, sortOrder } =
		ListSubscriptionsSchema.parse(query);

	const offset = (page - 1) * limit;

	// Build conditions
	const conditions = [];

	if (status) {
		conditions.push(eq(subscription.status, status));
	}

	if (planId) {
		conditions.push(eq(subscription.planId, planId));
	}

	if (search) {
		conditions.push(or(ilike(user.name, `%${search}%`), ilike(user.email, `%${search}%`)));
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	// Build order by
	const orderByColumn = {
		createdAt: subscription.createdAt,
		currentPeriodEnd: subscription.currentPeriodEnd,
		status: subscription.status,
	}[sortBy];

	const orderByFn = sortOrder === "asc" ? sql`${orderByColumn} ASC` : desc(orderByColumn);

	// Get subscriptions with user and plan info
	const subscriptions = await db
		.select({
			id: subscription.id,
			userId: subscription.userId,
			planId: subscription.planId,
			status: subscription.status,
			currentPeriodStart: subscription.currentPeriodStart,
			currentPeriodEnd: subscription.currentPeriodEnd,
			cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
			canceledAt: subscription.canceledAt,
			cancellationReason: subscription.cancellationReason,
			trialStart: subscription.trialStart,
			trialEnd: subscription.trialEnd,
			createdAt: subscription.createdAt,
			userName: user.name,
			userEmail: user.email,
			planName: plan.name,
			planPrice: plan.price,
		})
		.from(subscription)
		.innerJoin(user, eq(subscription.userId, user.id))
		.innerJoin(plan, eq(subscription.planId, plan.id))
		.where(whereClause)
		.orderBy(orderByFn)
		.limit(limit)
		.offset(offset);

	// Get total count
	const [{ total }] = await db
		.select({ total: count() })
		.from(subscription)
		.innerJoin(user, eq(subscription.userId, user.id))
		.where(whereClause);

	return c.json({
		success: true,
		subscriptions,
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
});

/**
 * GET /admin/subscriptions/stats
 * Get subscription statistics
 * Requires: users:read permission
 */
adminSubscriptionRoutes.get("/stats", requirePermission("users:read"), async (c) => {
	const now = new Date();
	const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
	const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

	// Total active subscriptions
	const [{ activeCount }] = await db
		.select({ activeCount: count() })
		.from(subscription)
		.where(eq(subscription.status, "active"));

	// Trialing
	const [{ trialingCount }] = await db
		.select({ trialingCount: count() })
		.from(subscription)
		.where(eq(subscription.status, "trialing"));

	// Past due
	const [{ pastDueCount }] = await db
		.select({ pastDueCount: count() })
		.from(subscription)
		.where(eq(subscription.status, "past_due"));

	// Canceled in last 30 days
	const [{ canceledRecentCount }] = await db
		.select({ canceledRecentCount: count() })
		.from(subscription)
		.where(and(eq(subscription.status, "canceled"), gte(subscription.canceledAt, thirtyDaysAgo)));

	// Expiring soon (within 7 days)
	const [{ expiringSoonCount }] = await db
		.select({ expiringSoonCount: count() })
		.from(subscription)
		.where(
			and(
				eq(subscription.status, "active"),
				eq(subscription.cancelAtPeriodEnd, true),
				lte(subscription.currentPeriodEnd, sevenDaysFromNow)
			)
		);

	// By status breakdown
	const byStatus = await db
		.select({
			status: subscription.status,
			count: count(),
		})
		.from(subscription)
		.groupBy(subscription.status)
		.orderBy(desc(count()));

	// By plan breakdown (active only)
	const byPlan = await db
		.select({
			planId: subscription.planId,
			planName: plan.name,
			count: count(),
		})
		.from(subscription)
		.innerJoin(plan, eq(subscription.planId, plan.id))
		.where(eq(subscription.status, "active"))
		.groupBy(subscription.planId, plan.name)
		.orderBy(desc(count()));

	return c.json({
		success: true,
		stats: {
			active: activeCount,
			trialing: trialingCount,
			pastDue: pastDueCount,
			canceledRecent: canceledRecentCount,
			expiringSoon: expiringSoonCount,
			byStatus,
			byPlan,
		},
	});
});

/**
 * GET /admin/subscriptions/plans
 * Get list of plans for filtering
 * Requires: users:read permission
 */
adminSubscriptionRoutes.get("/plans", requirePermission("users:read"), async (c) => {
	const plans = await db
		.select({
			id: plan.id,
			name: plan.name,
		})
		.from(plan)
		.where(eq(plan.isActive, true))
		.orderBy(plan.name);

	return c.json({
		success: true,
		plans,
	});
});

/**
 * GET /admin/subscriptions/:id
 * Get subscription details
 * Requires: users:read permission
 */
adminSubscriptionRoutes.get("/:id", requirePermission("users:read"), async (c) => {
	const { id } = c.req.param();

	const [sub] = await db
		.select({
			id: subscription.id,
			userId: subscription.userId,
			planId: subscription.planId,
			status: subscription.status,
			creemSubscriptionId: subscription.creemSubscriptionId,
			creemCustomerId: subscription.creemCustomerId,
			currentPeriodStart: subscription.currentPeriodStart,
			currentPeriodEnd: subscription.currentPeriodEnd,
			trialStart: subscription.trialStart,
			trialEnd: subscription.trialEnd,
			cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
			canceledAt: subscription.canceledAt,
			cancellationReason: subscription.cancellationReason,
			cancellationFeedback: subscription.cancellationFeedback,
			pausedAt: subscription.pausedAt,
			resumesAt: subscription.resumesAt,
			pastDueAt: subscription.pastDueAt,
			gracePeriodEndsAt: subscription.gracePeriodEndsAt,
			createdAt: subscription.createdAt,
			updatedAt: subscription.updatedAt,
			userName: user.name,
			userEmail: user.email,
			planName: plan.name,
			planPrice: plan.price,
			planInterval: plan.billingInterval,
		})
		.from(subscription)
		.innerJoin(user, eq(subscription.userId, user.id))
		.innerJoin(plan, eq(subscription.planId, plan.id))
		.where(eq(subscription.id, id))
		.limit(1);

	if (!sub) {
		return c.json({ success: false, error: "Subscription not found" }, 404);
	}

	return c.json({
		success: true,
		subscription: sub,
	});
});

const CancelSubscriptionSchema = z.object({
	reason: z.string().min(1).max(500),
	immediate: z.boolean().default(false),
});

/**
 * POST /admin/subscriptions/:id/cancel
 * Cancel a subscription
 * Requires: users:write permission
 */
adminSubscriptionRoutes.post("/:id/cancel", requirePermission("users:write"), async (c) => {
	const admin = c.get("user");
	const { id } = c.req.param();
	const data = CancelSubscriptionSchema.parse(await c.req.json());

	const [existing] = await db.select().from(subscription).where(eq(subscription.id, id)).limit(1);

	if (!existing) {
		return c.json({ success: false, error: "Subscription not found" }, 404);
	}

	if (existing.status === "canceled" || existing.status === "expired") {
		return c.json({ success: false, error: "Subscription is already canceled or expired" }, 400);
	}

	const updateData = data.immediate
		? {
				status: "canceled" as const,
				canceledAt: new Date(),
				cancellationReason: data.reason,
				updatedAt: new Date(),
			}
		: {
				cancelAtPeriodEnd: true,
				cancellationReason: data.reason,
				updatedAt: new Date(),
			};

	const [updated] = await db
		.update(subscription)
		.set(updateData)
		.where(eq(subscription.id, id))
		.returning();

	await logAuditEntry(c, {
		action: "subscription:cancel",
		resourceType: "subscription",
		resourceId: id,
		changes: {
			before: { status: existing.status, cancelAtPeriodEnd: existing.cancelAtPeriodEnd },
			after: {
				status: updated.status,
				cancelAtPeriodEnd: updated.cancelAtPeriodEnd,
				immediate: data.immediate,
			},
		},
		metadata: { reason: data.reason, adminId: admin?.id },
	});

	return c.json({
		success: true,
		subscription: updated,
	});
});

const ExtendSubscriptionSchema = z.object({
	days: z.number().int().min(1).max(365),
	reason: z.string().min(1).max(500),
});

/**
 * POST /admin/subscriptions/:id/extend
 * Extend subscription period
 * Requires: users:write permission
 */
adminSubscriptionRoutes.post("/:id/extend", requirePermission("users:write"), async (c) => {
	const admin = c.get("user");
	const { id } = c.req.param();
	const data = ExtendSubscriptionSchema.parse(await c.req.json());

	const [existing] = await db.select().from(subscription).where(eq(subscription.id, id)).limit(1);

	if (!existing) {
		return c.json({ success: false, error: "Subscription not found" }, 404);
	}

	const oldEnd = existing.currentPeriodEnd;
	const newEnd = new Date(oldEnd.getTime() + data.days * 24 * 60 * 60 * 1000);

	const [updated] = await db
		.update(subscription)
		.set({
			currentPeriodEnd: newEnd,
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, id))
		.returning();

	await logAuditEntry(c, {
		action: "subscription:extend",
		resourceType: "subscription",
		resourceId: id,
		changes: {
			before: { currentPeriodEnd: oldEnd },
			after: { currentPeriodEnd: newEnd, daysAdded: data.days },
		},
		metadata: { reason: data.reason, adminId: admin?.id },
	});

	return c.json({
		success: true,
		subscription: updated,
	});
});

const ResumeSubscriptionSchema = z.object({
	reason: z.string().min(1).max(500),
});

/**
 * POST /admin/subscriptions/:id/resume
 * Resume a cancelled subscription (if cancel_at_period_end)
 * Requires: users:write permission
 */
adminSubscriptionRoutes.post("/:id/resume", requirePermission("users:write"), async (c) => {
	const admin = c.get("user");
	const { id } = c.req.param();
	const data = ResumeSubscriptionSchema.parse(await c.req.json());

	const [existing] = await db.select().from(subscription).where(eq(subscription.id, id)).limit(1);

	if (!existing) {
		return c.json({ success: false, error: "Subscription not found" }, 404);
	}

	if (!existing.cancelAtPeriodEnd) {
		return c.json({ success: false, error: "Subscription is not scheduled for cancellation" }, 400);
	}

	const [updated] = await db
		.update(subscription)
		.set({
			cancelAtPeriodEnd: false,
			cancellationReason: null,
			updatedAt: new Date(),
		})
		.where(eq(subscription.id, id))
		.returning();

	await logAuditEntry(c, {
		action: "subscription:resume",
		resourceType: "subscription",
		resourceId: id,
		changes: {
			before: { cancelAtPeriodEnd: true },
			after: { cancelAtPeriodEnd: false },
		},
		metadata: { reason: data.reason, adminId: admin?.id },
	});

	return c.json({
		success: true,
		subscription: updated,
	});
});
