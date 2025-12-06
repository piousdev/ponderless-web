import { desc, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { pushSubscription } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { isPushConfigured } from "../../lib/push";

/**
 * GET /api/push/config - Get push notification configuration status
 * Returns whether push notifications are configured (OneSignal is set up)
 */
export async function getPushConfig(c: Context): Promise<Response> {
	return c.json({
		configured: isPushConfigured(),
		provider: "onesignal",
	});
}

/**
 * GET /api/push/subscriptions - List user's push subscriptions
 */
export async function listPushSubscriptions(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const subscriptions = await db
		.select({
			id: pushSubscription.id,
			endpoint: pushSubscription.endpoint,
			deviceType: pushSubscription.deviceType,
			deviceName: pushSubscription.deviceName,
			active: pushSubscription.active,
			lastUsedAt: pushSubscription.lastUsedAt,
			createdAt: pushSubscription.createdAt,
		})
		.from(pushSubscription)
		.where(eq(pushSubscription.userId, currentUser.id))
		.orderBy(desc(pushSubscription.createdAt));

	return c.json({ subscriptions, configured: isPushConfigured() });
}
