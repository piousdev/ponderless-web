/**
 * Admin Dashboard Routes
 *
 * GET /admin/dashboard/stats — Overview metrics for admin dashboard
 * GET /admin/dashboard/activity — Recent system activity
 * GET /admin/dashboard/alerts — System health alerts
 */

import { and, count, desc, eq, gte, isNotNull, isNull, lte, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db";
import {
	appFeedback,
	batchJob,
	exercise,
	exerciseAttempt,
	exerciseFeedback,
	subscription,
	user,
} from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requirePermission } from "../../middleware/auth-guards";

export const adminDashboardRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * Pagination schema for activity endpoint
 */
const ActivityQuerySchema = z.object({
	page: z.coerce.number().min(1).default(1),
	limit: z.coerce.number().min(1).max(100).default(20),
});

/**
 * GET /admin/dashboard/stats — Overview metrics for admin dashboard
 * Returns: totalUsers, activeUsers, totalExercises, totalCompletions
 * Requires: analytics:read permission
 */
adminDashboardRoutes.get("/stats", requirePermission("analytics:read"), async (c) => {
	const now = new Date();
	const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
	const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

	// Total users
	const [totalUsers] = await db.select({ count: count() }).from(user);

	// New users (last 30 days)
	const [newUsers30d] = await db
		.select({ count: count() })
		.from(user)
		.where(gte(user.createdAt, thirtyDaysAgo));

	// Previous 30 days for comparison
	const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
	const [newUsersPrev30d] = await db
		.select({ count: count() })
		.from(user)
		.where(and(gte(user.createdAt, sixtyDaysAgo), lte(user.createdAt, thirtyDaysAgo)));

	// Active users (users with attempts in last 7 days)
	const [activeUsers] = await db
		.select({ count: sql<number>`COUNT(DISTINCT ${exerciseAttempt.userId})` })
		.from(exerciseAttempt)
		.where(gte(exerciseAttempt.createdAt, sevenDaysAgo));

	// Previous 7 days for comparison
	const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
	const [activeUsersPrev7d] = await db
		.select({ count: sql<number>`COUNT(DISTINCT ${exerciseAttempt.userId})` })
		.from(exerciseAttempt)
		.where(
			and(
				gte(exerciseAttempt.createdAt, fourteenDaysAgo),
				lte(exerciseAttempt.createdAt, sevenDaysAgo)
			)
		);

	// Total exercises
	const [totalExercises] = await db.select({ count: count() }).from(exercise);

	// Published exercises (those with publishedAt date set)
	const [publishedExercises] = await db
		.select({ count: count() })
		.from(exercise)
		.where(isNotNull(exercise.publishedAt));

	// Total completions (all time)
	const [totalCompletions] = await db
		.select({ count: count() })
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.status, "completed"));

	// Completions last 30 days
	const [completions30d] = await db
		.select({ count: count() })
		.from(exerciseAttempt)
		.where(
			and(eq(exerciseAttempt.status, "completed"), gte(exerciseAttempt.createdAt, thirtyDaysAgo))
		);

	// Previous 30 days completions
	const [completionsPrev30d] = await db
		.select({ count: count() })
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.status, "completed"),
				gte(exerciseAttempt.createdAt, sixtyDaysAgo),
				lte(exerciseAttempt.createdAt, thirtyDaysAgo)
			)
		);

	// Active subscriptions
	const [activeSubscriptions] = await db
		.select({ count: count() })
		.from(subscription)
		.where(eq(subscription.status, "active"));

	// Calculate trends
	const calculateTrend = (current: number, previous: number): number => {
		if (previous === 0) return current > 0 ? 100 : 0;
		return Math.round(((current - previous) / previous) * 100);
	};

	return c.json({
		success: true,
		data: {
			users: {
				total: totalUsers?.count || 0,
				newLast30Days: newUsers30d?.count || 0,
				trend: calculateTrend(newUsers30d?.count || 0, newUsersPrev30d?.count || 0),
			},
			activeUsers: {
				last7Days: activeUsers?.count || 0,
				trend: calculateTrend(activeUsers?.count || 0, activeUsersPrev7d?.count || 0),
			},
			exercises: {
				total: totalExercises?.count || 0,
				published: publishedExercises?.count || 0,
			},
			completions: {
				total: totalCompletions?.count || 0,
				last30Days: completions30d?.count || 0,
				trend: calculateTrend(completions30d?.count || 0, completionsPrev30d?.count || 0),
			},
			subscriptions: {
				active: activeSubscriptions?.count || 0,
			},
			meta: {
				generatedAt: new Date().toISOString(),
			},
		},
	});
});

/**
 * GET /admin/dashboard/activity — Recent system activity
 * Returns: Paginated list of recent activity (user signups, exercise completions, feedback, etc.)
 * Requires: analytics:read permission
 */
adminDashboardRoutes.get("/activity", requirePermission("analytics:read"), async (c) => {
	const query = c.req.query();
	const parsed = ActivityQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { page, limit } = parsed.data;
	// Fetch one extra to determine if there's more data
	const fetchLimit = limit + 1;
	const offset = (page - 1) * limit;

	// Get recent user signups
	const recentUsers = await db
		.select({
			id: user.id,
			email: user.email,
			name: user.name,
			createdAt: user.createdAt,
		})
		.from(user)
		.orderBy(desc(user.createdAt))
		.limit(fetchLimit)
		.offset(offset);

	// Get recent exercise completions
	const recentCompletions = await db
		.select({
			id: exerciseAttempt.id,
			userId: exerciseAttempt.userId,
			exerciseId: exerciseAttempt.exerciseId,
			score: exerciseAttempt.score,
			createdAt: exerciseAttempt.createdAt,
			exerciseTitle: exercise.title,
		})
		.from(exerciseAttempt)
		.innerJoin(exercise, eq(exerciseAttempt.exerciseId, exercise.id))
		.where(eq(exerciseAttempt.status, "completed"))
		.orderBy(desc(exerciseAttempt.createdAt))
		.limit(fetchLimit)
		.offset(offset);

	// Get recent feedback
	const recentExerciseFeedback = await db
		.select({
			id: exerciseFeedback.id,
			userId: exerciseFeedback.userId,
			exerciseId: exerciseFeedback.exerciseId,
			rating: exerciseFeedback.rating,
			createdAt: exerciseFeedback.createdAt,
		})
		.from(exerciseFeedback)
		.orderBy(desc(exerciseFeedback.createdAt))
		.limit(fetchLimit)
		.offset(offset);

	const recentAppFeedback = await db
		.select({
			id: appFeedback.id,
			userId: appFeedback.userId,
			type: appFeedback.type,
			createdAt: appFeedback.createdAt,
		})
		.from(appFeedback)
		.orderBy(desc(appFeedback.createdAt))
		.limit(fetchLimit)
		.offset(offset);

	// Combine and sort all activities
	type ActivityItem = {
		type: "user_signup" | "exercise_completion" | "exercise_feedback" | "app_feedback";
		id: string;
		timestamp: Date;
		details: Record<string, unknown>;
	};

	const activities: ActivityItem[] = [
		...recentUsers.map((u) => ({
			type: "user_signup" as const,
			id: u.id,
			timestamp: u.createdAt,
			details: { email: u.email, name: u.name },
		})),
		...recentCompletions.map((c) => ({
			type: "exercise_completion" as const,
			id: c.id,
			timestamp: c.createdAt,
			details: { userId: c.userId, exerciseTitle: c.exerciseTitle, score: c.score },
		})),
		...recentExerciseFeedback.map((f) => ({
			type: "exercise_feedback" as const,
			id: f.id,
			timestamp: f.createdAt,
			details: { userId: f.userId, exerciseId: f.exerciseId, rating: f.rating },
		})),
		...recentAppFeedback.map((f) => ({
			type: "app_feedback" as const,
			id: f.id,
			timestamp: f.createdAt,
			details: { userId: f.userId, type: f.type },
		})),
	];

	// Sort by timestamp descending
	activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

	// Check if there's more data (we fetched limit+1 from each source)
	const hasMore = activities.length > limit;

	// Take only the requested limit
	const paginatedActivities = activities.slice(0, limit);

	return c.json({
		success: true,
		data: {
			activities: paginatedActivities,
			pagination: {
				page,
				limit,
				hasMore,
			},
			meta: {
				generatedAt: new Date().toISOString(),
			},
		},
	});
});

/**
 * GET /admin/dashboard/alerts — System health indicators
 * Returns: System health alerts and warnings
 * Requires: analytics:read permission
 */
adminDashboardRoutes.get("/alerts", requirePermission("analytics:read"), async (c) => {
	const now = new Date();
	const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
	const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

	type AlertLevel = "info" | "warning" | "error";
	type Alert = {
		id: string;
		level: AlertLevel;
		title: string;
		message: string;
		timestamp: Date;
	};

	const alerts: Alert[] = [];

	// Check for failed batch jobs (use startedAt since batchJob doesn't have updatedAt)
	const [failedJobs] = await db
		.select({ count: count() })
		.from(batchJob)
		.where(and(eq(batchJob.status, "failed"), gte(batchJob.startedAt, oneDayAgo)));

	if ((failedJobs?.count || 0) > 0) {
		alerts.push({
			id: "failed-jobs",
			level: "error",
			title: "Failed Background Jobs",
			message: `${failedJobs?.count} background job(s) failed in the last 24 hours`,
			timestamp: now,
		});
	}

	// Check for pending feedback
	const [pendingFeedback] = await db
		.select({ count: count() })
		.from(exerciseFeedback)
		.where(eq(exerciseFeedback.status, "pending"));

	if ((pendingFeedback?.count || 0) > 10) {
		alerts.push({
			id: "pending-feedback",
			level: "warning",
			title: "Pending Feedback",
			message: `${pendingFeedback?.count} exercise feedback items are pending review`,
			timestamp: now,
		});
	}

	// Check for low exercise completion rate
	const [totalAttempts] = await db
		.select({ count: count() })
		.from(exerciseAttempt)
		.where(gte(exerciseAttempt.createdAt, oneDayAgo));

	const [completedAttempts] = await db
		.select({ count: count() })
		.from(exerciseAttempt)
		.where(and(eq(exerciseAttempt.status, "completed"), gte(exerciseAttempt.createdAt, oneDayAgo)));

	const completionRate =
		(totalAttempts?.count || 0) > 0
			? ((completedAttempts?.count || 0) / (totalAttempts?.count || 1)) * 100
			: 100;

	if (completionRate < 50 && (totalAttempts?.count || 0) > 10) {
		alerts.push({
			id: "low-completion-rate",
			level: "warning",
			title: "Low Completion Rate",
			message: `Exercise completion rate is ${Math.round(completionRate)}% in the last 24 hours`,
			timestamp: now,
		});
	}

	// Check for recent signups (info)
	const [recentSignups] = await db
		.select({ count: count() })
		.from(user)
		.where(gte(user.createdAt, oneHourAgo));

	if ((recentSignups?.count || 0) > 0) {
		alerts.push({
			id: "recent-signups",
			level: "info",
			title: "New Signups",
			message: `${recentSignups?.count} new user(s) signed up in the last hour`,
			timestamp: now,
		});
	}

	// Check for unpublished exercises (those without publishedAt)
	const [unpublishedExercises] = await db
		.select({ count: count() })
		.from(exercise)
		.where(isNull(exercise.publishedAt));

	if ((unpublishedExercises?.count || 0) > 5) {
		alerts.push({
			id: "unpublished-exercises",
			level: "info",
			title: "Unpublished Exercises",
			message: `${unpublishedExercises?.count} exercise(s) are in draft state`,
			timestamp: now,
		});
	}

	// System health summary
	const systemHealth = {
		status: alerts.some((a) => a.level === "error")
			? "degraded"
			: alerts.some((a) => a.level === "warning")
				? "warning"
				: "healthy",
		errorCount: alerts.filter((a) => a.level === "error").length,
		warningCount: alerts.filter((a) => a.level === "warning").length,
		infoCount: alerts.filter((a) => a.level === "info").length,
	};

	return c.json({
		success: true,
		data: {
			systemHealth,
			alerts: alerts.sort((a, b) => {
				// Sort by level priority: error > warning > info
				const priority = { error: 0, warning: 1, info: 2 };
				return priority[a.level] - priority[b.level];
			}),
			meta: {
				generatedAt: new Date().toISOString(),
			},
		},
	});
});
