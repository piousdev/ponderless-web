import { and, eq, isNull } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { notification } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { NotificationIdParamSchema } from "../../lib/validations/notification";

/**
 * POST /api/notifications/:id/read - Mark notification as read
 */
export async function markAsRead(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = NotificationIdParamSchema.safeParse(c.req.param());

	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = parseResult.data;

	// Update notification if it belongs to the user and is not already read
	const [updated] = await db
		.update(notification)
		.set({ readAt: new Date() })
		.where(
			and(
				eq(notification.id, id),
				eq(notification.userId, currentUser.id),
				isNull(notification.readAt)
			)
		)
		.returning({ id: notification.id });

	if (!updated) {
		// Check if notification exists and belongs to user
		const [existing] = await db
			.select({ id: notification.id, readAt: notification.readAt })
			.from(notification)
			.where(and(eq(notification.id, id), eq(notification.userId, currentUser.id)));

		if (!existing) {
			return c.json({ error: "Notification not found" }, 404);
		}

		// Already read - return success (idempotent)
		return c.json({ success: true, alreadyRead: true });
	}

	return c.json({ success: true });
}

/**
 * POST /api/notifications/read-all - Mark all notifications as read
 */
export async function markAllAsRead(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const result = await db
		.update(notification)
		.set({ readAt: new Date() })
		.where(
			and(
				eq(notification.userId, currentUser.id),
				isNull(notification.readAt),
				isNull(notification.dismissedAt)
			)
		)
		.returning({ id: notification.id });

	return c.json({
		success: true,
		count: result.length,
	});
}
