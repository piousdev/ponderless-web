import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { notification } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { NotificationIdParamSchema } from "../../lib/validations/notification";

/**
 * DELETE /api/notifications/:id - Dismiss (soft-delete) a notification
 */
export async function dismissNotification(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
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

	// Soft-delete by setting dismissedAt
	const [updated] = await db
		.update(notification)
		.set({ dismissedAt: new Date() })
		.where(and(eq(notification.id, id), eq(notification.userId, currentUser.id)))
		.returning({ id: notification.id });

	if (!updated) {
		return c.json({ error: "Notification not found" }, 404);
	}

	return c.json({ success: true });
}
