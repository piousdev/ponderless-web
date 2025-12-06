import { desc, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../../../db";
import { notification, userProfile } from "../../../../db/schema";
import type { AuthVariables } from "../../../../lib/auth/middleware";
import { PaginationQuerySchema } from "../../../../lib/validations/user";

/**
 * GET /api/users/me/notifications - Get notification settings.
 */
export async function getNotificationSettings(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const profiles = await db
		.select({
			dailyReminderEnabled: userProfile.dailyReminderEnabled,
			dailyReminderTime: userProfile.dailyReminderTime,
			weekendRemindersEnabled: userProfile.weekendRemindersEnabled,
			emailNotificationsEnabled: userProfile.emailNotificationsEnabled,
			pushNotificationsEnabled: userProfile.pushNotificationsEnabled,
		})
		.from(userProfile)
		.where(eq(userProfile.userId, currentUser.id))
		.limit(1);

	const profile = profiles[0];

	if (!profile) {
		// Return defaults if no profile exists
		return c.json({
			settings: {
				dailyReminderEnabled: true,
				dailyReminderTime: "09:00",
				weekendRemindersEnabled: true,
				emailNotificationsEnabled: true,
				pushNotificationsEnabled: true,
			},
		});
	}

	return c.json({ settings: profile });
}

/**
 * GET /api/users/me/notifications/history - Get notification history.
 */
export async function getNotificationHistory(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const query = c.req.query();
	const parseResult = PaginationQuerySchema.safeParse(query);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit } = parseResult.data;
	const offset = (page - 1) * limit;

	const notifications = await db
		.select({
			id: notification.id,
			type: notification.type,
			title: notification.title,
			body: notification.body,
			actionUrl: notification.actionUrl,
			actionLabel: notification.actionLabel,
			readAt: notification.readAt,
			dismissedAt: notification.dismissedAt,
			channels: notification.channels,
			sentAt: notification.sentAt,
			createdAt: notification.createdAt,
		})
		.from(notification)
		.where(eq(notification.userId, currentUser.id))
		.orderBy(desc(notification.createdAt))
		.limit(limit)
		.offset(offset);

	// Get total count
	const countResult = await db
		.select({ id: notification.id })
		.from(notification)
		.where(eq(notification.userId, currentUser.id));

	const total = countResult.length;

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
