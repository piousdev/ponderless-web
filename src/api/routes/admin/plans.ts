/**
 * Admin Plans Routes
 *
 * GET /admin/plans — list plans with subscriber counts
 * GET /admin/plans/:id — get plan details
 * POST /admin/plans — create plan
 * PATCH /admin/plans/:id — update plan
 * DELETE /admin/plans/:id — soft delete plan
 * GET /admin/plans/:id/subscribers — list plan subscribers
 */

import { and, count, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { plan, subscription, user } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logger } from "../../lib/logger";
import { parsePaginationParams } from "../../lib/pagination";
import {
	CreatePlanSchema,
	ListPlansQuerySchema,
	UpdatePlanSchema,
} from "../../lib/validations/admin";
import { createChangeDiff, logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminPlanRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * GET /admin/plans — List all plans with subscriber counts
 * Requires: system:read permission
 */
adminPlanRoutes.get("/", requirePermission("system:read"), async (c) => {
	const query = c.req.query();
	const parsed = ListPlansQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const params = parsed.data;
	const { limit, offset } = parsePaginationParams(params);
	const { active, interval } = params;

	// Build conditions
	const conditions = [];
	if (active === "true") {
		conditions.push(eq(plan.active, true));
	} else if (active === "false") {
		conditions.push(eq(plan.active, false));
	}
	// "all" or undefined: no active filter

	if (interval) {
		conditions.push(eq(plan.interval, interval));
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	// Get plans with subscriber counts
	const plans = await db
		.select({
			id: plan.id,
			name: plan.name,
			slug: plan.slug,
			description: plan.description,
			priceCents: plan.priceCents,
			currency: plan.currency,
			interval: plan.interval,
			intervalCount: plan.intervalCount,
			trialDays: plan.trialDays,
			features: plan.features,
			creemProductId: plan.creemProductId,
			creemPriceId: plan.creemPriceId,
			active: plan.active,
			displayOrder: plan.displayOrder,
			highlighted: plan.highlighted,
			createdAt: plan.createdAt,
			updatedAt: plan.updatedAt,
			// Count active subscribers (active or trialing status)
			subscriberCount: sql<number>`(
				SELECT COUNT(*)::int FROM subscription
				WHERE subscription.plan_id = ${plan.id}
				AND subscription.status IN ('active', 'trialing')
			)`,
		})
		.from(plan)
		.where(whereClause)
		.orderBy(plan.displayOrder, plan.createdAt)
		.limit(limit)
		.offset(offset);

	// Get total count
	const totalResult = await db.select({ total: count() }).from(plan).where(whereClause);
	const total = totalResult[0]?.total ?? 0;
	const page = Math.floor(offset / limit) + 1;

	return c.json({
		success: true,
		data: plans,
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
});

/**
 * GET /admin/plans/:id — Get plan details
 * Requires: system:read permission
 */
adminPlanRoutes.get("/:id", requirePermission("system:read"), async (c) => {
	const id = c.req.param("id");

	const planResult = await db
		.select({
			id: plan.id,
			name: plan.name,
			slug: plan.slug,
			description: plan.description,
			priceCents: plan.priceCents,
			currency: plan.currency,
			interval: plan.interval,
			intervalCount: plan.intervalCount,
			trialDays: plan.trialDays,
			features: plan.features,
			creemProductId: plan.creemProductId,
			creemPriceId: plan.creemPriceId,
			active: plan.active,
			displayOrder: plan.displayOrder,
			highlighted: plan.highlighted,
			createdAt: plan.createdAt,
			updatedAt: plan.updatedAt,
			subscriberCount: sql<number>`(
				SELECT COUNT(*)::int FROM subscription
				WHERE subscription.plan_id = ${plan.id}
				AND subscription.status IN ('active', 'trialing')
			)`,
		})
		.from(plan)
		.where(eq(plan.id, id))
		.limit(1);

	const planData = planResult[0];
	if (!planData) {
		return c.json({ success: false, error: "Plan not found" }, 404);
	}

	// Get subscriber breakdown by status
	const subscriberStats = await db
		.select({
			status: subscription.status,
			count: count(),
		})
		.from(subscription)
		.where(eq(subscription.planId, id))
		.groupBy(subscription.status);

	return c.json({
		success: true,
		data: {
			...planData,
			subscriberStats: subscriberStats.reduce(
				(acc, { status, count: cnt }) => {
					acc[status] = cnt;
					return acc;
				},
				{} as Record<string, number>
			),
		},
	});
});

/**
 * POST /admin/plans — Create a new plan
 * Requires: system:write permission
 */
adminPlanRoutes.post("/", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const body = await c.req.json();

	const parsed = CreatePlanSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// Check if slug already exists
	const existing = await db
		.select({ id: plan.id })
		.from(plan)
		.where(eq(plan.slug, data.slug))
		.limit(1);

	if (existing.length > 0) {
		return c.json({ success: false, error: "Plan with this slug already exists" }, 409);
	}

	const createResult = await db
		.insert(plan)
		.values({
			name: data.name,
			slug: data.slug,
			description: data.description,
			priceCents: data.priceCents,
			currency: data.currency,
			interval: data.interval,
			intervalCount: data.intervalCount,
			trialDays: data.trialDays,
			features: data.features,
			creemProductId: data.creemProductId,
			creemPriceId: data.creemPriceId,
			active: data.active,
			displayOrder: data.displayOrder,
			highlighted: data.highlighted,
		})
		.returning();

	const created = createResult[0];

	await logAuditEntry(c, {
		action: "plan:create",
		resourceType: "plan",
		resourceId: created?.id,
		changes: { after: data as Record<string, unknown> },
	});

	logger.info({ planId: created?.id, slug: data.slug, createdBy: admin?.id }, "Plan created");

	return c.json({ success: true, data: created }, 201);
});

/**
 * PATCH /admin/plans/:id — Update a plan
 * Requires: system:write permission
 */
adminPlanRoutes.patch("/:id", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const id = c.req.param("id");
	const body = await c.req.json();

	const parsed = UpdatePlanSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	// Get current plan
	const currentResult = await db.select().from(plan).where(eq(plan.id, id)).limit(1);
	const current = currentResult[0];

	if (!current) {
		return c.json({ success: false, error: "Plan not found" }, 404);
	}

	const data = parsed.data;

	// Build update object
	const updateData: Record<string, unknown> = {
		updatedAt: new Date(),
	};

	if (data.name !== undefined) updateData.name = data.name;
	if (data.description !== undefined) updateData.description = data.description;
	if (data.priceCents !== undefined) updateData.priceCents = data.priceCents;
	if (data.currency !== undefined) updateData.currency = data.currency;
	if (data.interval !== undefined) updateData.interval = data.interval;
	if (data.intervalCount !== undefined) updateData.intervalCount = data.intervalCount;
	if (data.trialDays !== undefined) updateData.trialDays = data.trialDays;
	if (data.features !== undefined) updateData.features = data.features;
	if (data.creemProductId !== undefined) updateData.creemProductId = data.creemProductId;
	if (data.creemPriceId !== undefined) updateData.creemPriceId = data.creemPriceId;
	if (data.active !== undefined) updateData.active = data.active;
	if (data.displayOrder !== undefined) updateData.displayOrder = data.displayOrder;
	if (data.highlighted !== undefined) updateData.highlighted = data.highlighted;

	const updateResult = await db.update(plan).set(updateData).where(eq(plan.id, id)).returning();
	const updated = updateResult[0];

	await logAuditEntry(c, {
		action: "plan:update",
		resourceType: "plan",
		resourceId: id,
		changes: createChangeDiff(
			current as Record<string, unknown>,
			updated as Record<string, unknown>
		),
	});

	logger.info({ planId: id, updatedBy: admin?.id }, "Plan updated");

	return c.json({ success: true, data: updated });
});

/**
 * DELETE /admin/plans/:id — Soft delete a plan
 * Requires: system:write permission
 *
 * Will fail if plan has active subscribers.
 * Use PATCH to set active=false to archive instead.
 */
adminPlanRoutes.delete("/:id", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const id = c.req.param("id");

	// Get current plan
	const currentResult = await db.select().from(plan).where(eq(plan.id, id)).limit(1);
	const current = currentResult[0];

	if (!current) {
		return c.json({ success: false, error: "Plan not found" }, 404);
	}

	// Check for active subscribers
	const subscriberResult = await db
		.select({ subscriberCount: count() })
		.from(subscription)
		.where(and(eq(subscription.planId, id), sql`${subscription.status} IN ('active', 'trialing')`));

	const subscriberCount = subscriberResult[0]?.subscriberCount ?? 0;

	if (subscriberCount > 0) {
		return c.json(
			{
				success: false,
				error: `Cannot delete plan with ${subscriberCount} active subscriber(s). Archive the plan instead by setting active=false.`,
			},
			400
		);
	}

	// Soft delete by setting active to false and adding a deleted marker
	// Since there's no deletedAt column, we'll just deactivate and log
	await db
		.update(plan)
		.set({
			active: false,
			updatedAt: new Date(),
		})
		.where(eq(plan.id, id));

	await logAuditEntry(c, {
		action: "plan:delete",
		resourceType: "plan",
		resourceId: id,
		changes: { before: current as Record<string, unknown> },
		metadata: { softDelete: true },
	});

	logger.info({ planId: id, deletedBy: admin?.id }, "Plan deleted (soft)");

	return c.json({ success: true, message: "Plan archived successfully" });
});

/**
 * GET /admin/plans/:id/subscribers — List plan subscribers
 * Requires: system:read permission
 */
adminPlanRoutes.get("/:id/subscribers", requirePermission("system:read"), async (c) => {
	const id = c.req.param("id");
	const query = c.req.query();

	const parsed = ListPlansQuerySchema.safeParse(query);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const params = parsed.data;
	const { limit, offset } = parsePaginationParams(params);

	// Verify plan exists
	const planResult = await db.select({ id: plan.id }).from(plan).where(eq(plan.id, id)).limit(1);

	if (!planResult[0]) {
		return c.json({ success: false, error: "Plan not found" }, 404);
	}

	// Get subscribers with user info
	const subscribers = await db
		.select({
			subscriptionId: subscription.id,
			status: subscription.status,
			currentPeriodStart: subscription.currentPeriodStart,
			currentPeriodEnd: subscription.currentPeriodEnd,
			cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
			createdAt: subscription.createdAt,
			userId: user.id,
			userName: user.name,
			userEmail: user.email,
			userImage: user.image,
		})
		.from(subscription)
		.innerJoin(user, eq(subscription.userId, user.id))
		.where(eq(subscription.planId, id))
		.orderBy(desc(subscription.createdAt))
		.limit(limit)
		.offset(offset);

	// Get total count
	const totalResult = await db
		.select({ total: count() })
		.from(subscription)
		.where(eq(subscription.planId, id));

	const total = totalResult[0]?.total ?? 0;
	const page = Math.floor(offset / limit) + 1;

	return c.json({
		success: true,
		data: subscribers,
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
});
