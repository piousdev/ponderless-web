import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { pushSubscription } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { PushSubscriptionIdParamSchema, UnsubscribePushSchema } from "../../lib/validations/push";

/**
 * DELETE /api/push/subscribe - Unsubscribe current device by endpoint
 */
export async function unsubscribeByEndpoint(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const body = await c.req.json().catch(() => ({}));
	const parseResult = UnsubscribePushSchema.safeParse(body);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { endpoint } = parseResult.data;

	// Delete subscription by endpoint if it belongs to the user
	const [deleted] = await db
		.delete(pushSubscription)
		.where(
			and(eq(pushSubscription.endpoint, endpoint), eq(pushSubscription.userId, currentUser.id))
		)
		.returning({ id: pushSubscription.id });

	if (!deleted) {
		return c.json({ error: "Subscription not found" }, 404);
	}

	return c.json({ success: true });
}

/**
 * DELETE /api/push/subscriptions/:id - Remove specific subscription by ID
 */
export async function deletePushSubscription(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = PushSubscriptionIdParamSchema.safeParse(c.req.param());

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

	// Delete subscription if it belongs to the user
	const [deleted] = await db
		.delete(pushSubscription)
		.where(and(eq(pushSubscription.id, id), eq(pushSubscription.userId, currentUser.id)))
		.returning({ id: pushSubscription.id });

	if (!deleted) {
		return c.json({ error: "Subscription not found" }, 404);
	}

	return c.json({ success: true });
}
