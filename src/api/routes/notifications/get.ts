import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { notification } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { NotificationListQuerySchema } from "../../lib/validations/notification";

/**
 * GET /api/notifications - List notifications (paginated, unread first)
 */
export async function listNotifications(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const query = c.req.query();
	const parseResult = NotificationListQuerySchema.safeParse(query);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit, type, unreadOnly } = parseResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [
		eq(notification.userId, currentUser.id),
		isNull(notification.dismissedAt), // Exclude dismissed notifications
	];

	if (type) {
		conditions.push(eq(notification.type, type));
	}

	if (unreadOnly) {
		conditions.push(isNull(notification.readAt));
	}

	// Query notifications ordered by: unread first, then by createdAt desc
	const notifications = await db
		.select({
			id: notification.id,
			type: notification.type,
			title: notification.title,
			body: notification.body,
			actionUrl: notification.actionUrl,
			actionLabel: notification.actionLabel,
			data: notification.data,
			readAt: notification.readAt,
			dismissedAt: notification.dismissedAt,
			channels: notification.channels,
			createdAt: notification.createdAt,
		})
		.from(notification)
		.where(and(...conditions))
		.orderBy(
			// Unread notifications first (NULL readAt values come first)
			sql`CASE WHEN ${notification.readAt} IS NULL THEN 0 ELSE 1 END`,
			desc(notification.createdAt)
		)
		.limit(limit)
		.offset(offset);

	// Get total count
	const [countResult] = await db
		.select({ total: count() })
		.from(notification)
		.where(and(...conditions));

	const total = countResult?.total ?? 0;

	return c.json({
		notifications,
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
}

/**
 * GET /api/notifications/unread/count - Get unread notification count
 */
export async function getUnreadCount(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const [result] = await db
		.select({ count: count() })
		.from(notification)
		.where(
			and(
				eq(notification.userId, currentUser.id),
				isNull(notification.readAt),
				isNull(notification.dismissedAt)
			)
		);

	return c.json({ count: result?.count ?? 0 });
}
