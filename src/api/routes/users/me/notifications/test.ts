import type { Context } from "hono";
import { db } from "../../../../db";
import { notification } from "../../../../db/schema";
import type { AuthVariables } from "../../../../lib/auth/middleware";
import { TestNotificationSchema } from "../../../../lib/validations/user";

/**
 * POST /api/users/me/notifications/test - Send a test notification.
 */
export async function sendTestNotification(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		return c.json({ error: "Invalid JSON body" }, 400);
	}

	const parseResult = TestNotificationSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { channel } = parseResult.data;

	// Create a test notification record
	const [testNotification] = await db
		.insert(notification)
		.values({
			userId: currentUser.id,
			type: "test",
			title: "Test Notification",
			body: `This is a test notification for the ${channel} channel. If you received this, your notifications are working correctly!`,
			channels: {
				inApp: channel === "in_app",
				push: channel === "push",
				email: channel === "email",
			},
			sentAt: new Date(),
		})
		.returning({
			id: notification.id,
			type: notification.type,
			title: notification.title,
			body: notification.body,
			channels: notification.channels,
			sentAt: notification.sentAt,
		});

	// TODO: Actually send the notification through the appropriate channel
	// For now, we just create the record
	// - For push: use web push API
	// - For email: use email service
	// - For in_app: already created the record

	return c.json({
		success: true,
		message: `Test notification sent via ${channel}`,
		notification: testNotification,
	});
}
