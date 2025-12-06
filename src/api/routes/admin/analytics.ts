/**
 * Admin Analytics Routes
 *
 * GET /admin/analytics/users — user growth, retention metrics
 * GET /admin/analytics/exercises — exercise completion rates
 * GET /admin/analytics/revenue — MRR, churn, etc.
 */

import { and, count, desc, eq, gte, lte, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { exercise, exerciseAttempt, invoice, subscription, user } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { AnalyticsQuerySchema } from "../../lib/validations/admin";
import { requirePermission } from "../../middleware/auth-guards";

export const adminAnalyticsRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * Helper to get date range from query params
 */
function getDateRange(query: { from?: string; to?: string }) {
	const now = new Date();
	const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

	return {
		from: query.from ? new Date(query.from) : thirtyDaysAgo,
		to: query.to ? new Date(query.to) : now,
	};
}

/**
 * GET /admin/analytics/users — User growth and retention metrics
 * Requires: analytics:read permission
 */
adminAnalyticsRoutes.get("/users", requirePermission("analytics:read"), async (c) => {
	const query = c.req.query();
	const parsed = AnalyticsQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { from, to } = getDateRange(parsed.data);

	// Total users
	const [totalUsers] = await db.select({ count: count() }).from(user);

	// New users in period
	const [newUsers] = await db
		.select({ count: count() })
		.from(user)
		.where(and(gte(user.createdAt, from), lte(user.createdAt, to)));

	// Active users (users who completed at least one exercise in period)
	const [activeUsers] = await db
		.select({ count: sql<number>`COUNT(DISTINCT ${exerciseAttempt.userId})` })
		.from(exerciseAttempt)
		.where(and(gte(exerciseAttempt.createdAt, from), lte(exerciseAttempt.createdAt, to)));

	// Verified vs unverified
	const [verifiedUsers] = await db
		.select({ count: count() })
		.from(user)
		.where(eq(user.emailVerified, true));

	// Users by role
	const usersByRole = await db
		.select({
			role: user.role,
			count: count(),
		})
		.from(user)
		.groupBy(user.role);

	// Daily signups in period (for charting)
	const dailySignups = await db
		.select({
			date: sql<string>`DATE(${user.createdAt})`,
			count: count(),
		})
		.from(user)
		.where(and(gte(user.createdAt, from), lte(user.createdAt, to)))
		.groupBy(sql`DATE(${user.createdAt})`)
		.orderBy(sql`DATE(${user.createdAt})`);

	// Retention: users who signed up 7+ days ago and were active in last 7 days
	const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

	const [usersSignedUpBefore7Days] = await db
		.select({ count: count() })
		.from(user)
		.where(lte(user.createdAt, sevenDaysAgo));

	const [retainedUsers] = await db
		.select({ count: sql<number>`COUNT(DISTINCT ${exerciseAttempt.userId})` })
		.from(exerciseAttempt)
		.innerJoin(user, eq(exerciseAttempt.userId, user.id))
		.where(and(lte(user.createdAt, sevenDaysAgo), gte(exerciseAttempt.createdAt, sevenDaysAgo)));

	const retentionRate =
		(usersSignedUpBefore7Days?.count || 0) > 0
			? ((retainedUsers?.count || 0) / (usersSignedUpBefore7Days?.count || 1)) * 100
			: 0;

	return c.json({
		success: true,
		data: {
			period: { from: from.toISOString(), to: to.toISOString() },
			summary: {
				totalUsers: totalUsers?.count || 0,
				newUsers: newUsers?.count || 0,
				activeUsers: activeUsers?.count || 0,
				verifiedUsers: verifiedUsers?.count || 0,
				retentionRate7Day: Math.round(retentionRate * 100) / 100,
			},
			breakdown: {
				byRole: usersByRole,
				dailySignups,
			},
			meta: {
				cached: false,
				generatedAt: new Date().toISOString(),
			},
		},
	});
});

/**
 * GET /admin/analytics/exercises — Exercise completion rates
 * Requires: analytics:read permission
 */
adminAnalyticsRoutes.get("/exercises", requirePermission("analytics:read"), async (c) => {
	const query = c.req.query();
	const parsed = AnalyticsQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { from, to } = getDateRange(parsed.data);

	// Total attempts in period
	const [totalAttempts] = await db
		.select({ count: count() })
		.from(exerciseAttempt)
		.where(and(gte(exerciseAttempt.createdAt, from), lte(exerciseAttempt.createdAt, to)));

	// Completed attempts
	const [completedAttempts] = await db
		.select({ count: count() })
		.from(exerciseAttempt)
		.where(
			and(
				gte(exerciseAttempt.createdAt, from),
				lte(exerciseAttempt.createdAt, to),
				eq(exerciseAttempt.status, "completed")
			)
		);

	// Average score
	const [avgScore] = await db
		.select({
			avg: sql<number>`AVG(${exerciseAttempt.score})`,
		})
		.from(exerciseAttempt)
		.where(
			and(
				gte(exerciseAttempt.createdAt, from),
				lte(exerciseAttempt.createdAt, to),
				eq(exerciseAttempt.status, "completed")
			)
		);

	// Attempts by exercise type
	const attemptsByType = await db
		.select({
			exerciseType: exercise.exerciseType,
			attempts: count(),
			avgScore: sql<number>`AVG(${exerciseAttempt.score})`,
		})
		.from(exerciseAttempt)
		.innerJoin(exercise, eq(exerciseAttempt.exerciseId, exercise.id))
		.where(and(gte(exerciseAttempt.createdAt, from), lte(exerciseAttempt.createdAt, to)))
		.groupBy(exercise.exerciseType);

	// Daily completions
	const dailyCompletions = await db
		.select({
			date: sql<string>`DATE(${exerciseAttempt.createdAt})`,
			attempts: count(),
			completed: sql<number>`SUM(CASE WHEN ${exerciseAttempt.status} = 'completed' THEN 1 ELSE 0 END)`,
		})
		.from(exerciseAttempt)
		.where(and(gte(exerciseAttempt.createdAt, from), lte(exerciseAttempt.createdAt, to)))
		.groupBy(sql`DATE(${exerciseAttempt.createdAt})`)
		.orderBy(sql`DATE(${exerciseAttempt.createdAt})`);

	// Top exercises by completions
	const topExercises = await db
		.select({
			exerciseId: exerciseAttempt.exerciseId,
			title: exercise.title,
			completions: count(),
			avgScore: sql<number>`AVG(${exerciseAttempt.score})`,
		})
		.from(exerciseAttempt)
		.innerJoin(exercise, eq(exerciseAttempt.exerciseId, exercise.id))
		.where(
			and(
				gte(exerciseAttempt.createdAt, from),
				lte(exerciseAttempt.createdAt, to),
				eq(exerciseAttempt.status, "completed")
			)
		)
		.groupBy(exerciseAttempt.exerciseId, exercise.title)
		.orderBy(desc(count()))
		.limit(10);

	const completionRate =
		(totalAttempts?.count || 0) > 0
			? ((completedAttempts?.count || 0) / (totalAttempts?.count || 1)) * 100
			: 0;

	return c.json({
		success: true,
		data: {
			period: { from: from.toISOString(), to: to.toISOString() },
			summary: {
				totalAttempts: totalAttempts?.count || 0,
				completedAttempts: completedAttempts?.count || 0,
				completionRate: Math.round(completionRate * 100) / 100,
				averageScore: Math.round((avgScore?.avg || 0) * 100) / 100,
			},
			breakdown: {
				byType: attemptsByType,
				dailyCompletions,
				topExercises,
			},
			meta: {
				cached: false,
				generatedAt: new Date().toISOString(),
			},
		},
	});
});

/**
 * GET /admin/analytics/revenue — Revenue and subscription metrics
 * Requires: analytics:read permission
 */
adminAnalyticsRoutes.get("/revenue", requirePermission("analytics:read"), async (c) => {
	const query = c.req.query();
	const parsed = AnalyticsQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { from, to } = getDateRange(parsed.data);

	// Active subscriptions
	const [activeSubscriptions] = await db
		.select({ count: count() })
		.from(subscription)
		.where(eq(subscription.status, "active"));

	// Subscriptions by status
	const subscriptionsByStatus = await db
		.select({
			status: subscription.status,
			count: count(),
		})
		.from(subscription)
		.groupBy(subscription.status);

	// New subscriptions in period
	const [newSubscriptions] = await db
		.select({ count: count() })
		.from(subscription)
		.where(and(gte(subscription.createdAt, from), lte(subscription.createdAt, to)));

	// Canceled subscriptions in period
	const [canceledSubscriptions] = await db
		.select({ count: count() })
		.from(subscription)
		.where(and(gte(subscription.canceledAt, from), lte(subscription.canceledAt, to)));

	// Churn rate
	const startOfPeriodSubs = await db
		.select({ count: count() })
		.from(subscription)
		.where(and(eq(subscription.status, "active"), lte(subscription.createdAt, from)));

	const churnRate =
		(startOfPeriodSubs[0]?.count || 0) > 0
			? ((canceledSubscriptions?.count || 0) / (startOfPeriodSubs[0]?.count || 1)) * 100
			: 0;

	// Revenue from invoices
	const [totalRevenue] = await db
		.select({
			total: sql<number>`COALESCE(SUM(${invoice.totalCents}), 0)`,
		})
		.from(invoice)
		.where(
			and(gte(invoice.createdAt, from), lte(invoice.createdAt, to), eq(invoice.status, "paid"))
		);

	// MRR estimate (active subs * average plan price)
	// This is a simplified calculation
	const mrr = (activeSubscriptions?.count || 0) * 9.99; // Assuming $9.99 avg

	// Daily revenue
	const dailyRevenue = await db
		.select({
			date: sql<string>`DATE(${invoice.createdAt})`,
			revenue: sql<number>`COALESCE(SUM(${invoice.totalCents}), 0)`,
			count: count(),
		})
		.from(invoice)
		.where(
			and(gte(invoice.createdAt, from), lte(invoice.createdAt, to), eq(invoice.status, "paid"))
		)
		.groupBy(sql`DATE(${invoice.createdAt})`)
		.orderBy(sql`DATE(${invoice.createdAt})`);

	return c.json({
		success: true,
		data: {
			period: { from: from.toISOString(), to: to.toISOString() },
			summary: {
				activeSubscriptions: activeSubscriptions?.count || 0,
				newSubscriptions: newSubscriptions?.count || 0,
				canceledSubscriptions: canceledSubscriptions?.count || 0,
				churnRate: Math.round(churnRate * 100) / 100,
				totalRevenue: totalRevenue?.total || 0,
				estimatedMRR: Math.round(mrr * 100) / 100,
			},
			breakdown: {
				byStatus: subscriptionsByStatus,
				dailyRevenue,
			},
			meta: {
				cached: false,
				generatedAt: new Date().toISOString(),
				note: "MRR is estimated based on average plan price",
			},
		},
	});
});
