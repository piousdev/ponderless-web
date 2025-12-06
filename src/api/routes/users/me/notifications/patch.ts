import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../../../db";
import { userProfile } from "../../../../db/schema";
import type { AuthVariables } from "../../../../lib/auth/middleware";
import { UpdateNotificationPreferencesSchema } from "../../../../lib/validations/user";

/**
 * PATCH /api/users/me/notifications - Update notification settings.
 */
export async function updateNotificationSettings(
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

	const parseResult = UpdateNotificationPreferencesSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const {
		dailyReminderEnabled,
		dailyReminderTime,
		weekendRemindersEnabled,
		emailNotificationsEnabled,
		pushNotificationsEnabled,
	} = parseResult.data;

	// Build update object with only provided fields
	const updateData: {
		dailyReminderEnabled?: boolean;
		dailyReminderTime?: string;
		weekendRemindersEnabled?: boolean;
		emailNotificationsEnabled?: boolean;
		pushNotificationsEnabled?: boolean;
		updatedAt: Date;
	} = {
		updatedAt: new Date(),
	};

	if (dailyReminderEnabled !== undefined) {
		updateData.dailyReminderEnabled = dailyReminderEnabled;
	}
	if (dailyReminderTime !== undefined) {
		updateData.dailyReminderTime = dailyReminderTime;
	}
	if (weekendRemindersEnabled !== undefined) {
		updateData.weekendRemindersEnabled = weekendRemindersEnabled;
	}
	if (emailNotificationsEnabled !== undefined) {
		updateData.emailNotificationsEnabled = emailNotificationsEnabled;
	}
	if (pushNotificationsEnabled !== undefined) {
		updateData.pushNotificationsEnabled = pushNotificationsEnabled;
	}

	// Check if profile exists
	const existingProfile = await db
		.select({ id: userProfile.id })
		.from(userProfile)
		.where(eq(userProfile.userId, currentUser.id))
		.limit(1);

	let updatedSettings;

	if (existingProfile.length === 0) {
		// Create new profile with provided values
		[updatedSettings] = await db
			.insert(userProfile)
			.values({
				userId: currentUser.id,
				...updateData,
			})
			.returning({
				dailyReminderEnabled: userProfile.dailyReminderEnabled,
				dailyReminderTime: userProfile.dailyReminderTime,
				weekendRemindersEnabled: userProfile.weekendRemindersEnabled,
				emailNotificationsEnabled: userProfile.emailNotificationsEnabled,
				pushNotificationsEnabled: userProfile.pushNotificationsEnabled,
			});
	} else {
		// Update existing profile
		[updatedSettings] = await db
			.update(userProfile)
			.set(updateData)
			.where(eq(userProfile.userId, currentUser.id))
			.returning({
				dailyReminderEnabled: userProfile.dailyReminderEnabled,
				dailyReminderTime: userProfile.dailyReminderTime,
				weekendRemindersEnabled: userProfile.weekendRemindersEnabled,
				emailNotificationsEnabled: userProfile.emailNotificationsEnabled,
				pushNotificationsEnabled: userProfile.pushNotificationsEnabled,
			});
	}

	return c.json({
		success: true,
		settings: updatedSettings,
	});
}
