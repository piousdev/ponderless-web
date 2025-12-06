import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { pushSubscription } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { isPushConfigured, syncUser } from "../../lib/push";
import { CreatePushSubscriptionSchema } from "../../lib/validations/push";

/**
 * POST /api/push/subscribe - Register a push subscription
 *
 * With OneSignal, the actual subscription is handled client-side via their SDK.
 * This endpoint records the subscription in our database for:
 * - Tracking which devices a user has enabled push on
 * - Device management (allow users to see/remove devices)
 * - Analytics
 *
 * The OneSignal SDK handles the actual browser push subscription.
 */
export async function createPushSubscription(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const body = await c.req.json().catch(() => ({}));
	const parseResult = CreatePushSubscriptionSchema.safeParse(body);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { endpoint, keys, deviceName, deviceType } = parseResult.data;

	// Check if endpoint already exists
	const [existing] = await db
		.select({ id: pushSubscription.id, userId: pushSubscription.userId })
		.from(pushSubscription)
		.where(eq(pushSubscription.endpoint, endpoint));

	if (existing) {
		// If it belongs to this user, update it
		if (existing.userId === currentUser.id) {
			const [updated] = await db
				.update(pushSubscription)
				.set({
					keys,
					deviceName,
					deviceType,
					active: true,
					failureCount: 0,
					lastFailureReason: null,
					updatedAt: new Date(),
				})
				.where(eq(pushSubscription.id, existing.id))
				.returning({
					id: pushSubscription.id,
					endpoint: pushSubscription.endpoint,
					deviceType: pushSubscription.deviceType,
					deviceName: pushSubscription.deviceName,
					active: pushSubscription.active,
					lastUsedAt: pushSubscription.lastUsedAt,
					createdAt: pushSubscription.createdAt,
				});

			return c.json({
				subscription: updated,
				configured: isPushConfigured(),
			});
		}

		// If it belongs to another user, remove it from them and assign to current user
		await db.delete(pushSubscription).where(eq(pushSubscription.id, existing.id));
	}

	// Get user agent from request
	const userAgent = c.req.header("User-Agent") ?? null;

	// Create new subscription
	const [created] = await db
		.insert(pushSubscription)
		.values({
			userId: currentUser.id,
			endpoint,
			keys,
			userAgent,
			deviceType,
			deviceName,
		})
		.returning({
			id: pushSubscription.id,
			endpoint: pushSubscription.endpoint,
			deviceType: pushSubscription.deviceType,
			deviceName: pushSubscription.deviceName,
			active: pushSubscription.active,
			lastUsedAt: pushSubscription.lastUsedAt,
			createdAt: pushSubscription.createdAt,
		});

	// Sync user to OneSignal (creates user if doesn't exist)
	// This allows us to target this user by their ID
	await syncUser(currentUser.id);

	return c.json(
		{
			subscription: created,
			configured: isPushConfigured(),
		},
		201
	);
}
