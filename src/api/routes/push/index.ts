import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../lib/auth/middleware";
import { deletePushSubscription, unsubscribeByEndpoint } from "./delete";
import { getPushConfig, listPushSubscriptions } from "./get";
import { createPushSubscription } from "./post";

const pushRoutes = new Hono<{ Variables: AuthVariables }>();

// GET /api/push/config - Get push configuration status (public)
pushRoutes.get("/config", getPushConfig);

// All other routes require authentication
pushRoutes.use("*", requireAuth);

// POST /api/push/subscribe - Register push subscription
pushRoutes.post("/subscribe", createPushSubscription);

// DELETE /api/push/subscribe - Unsubscribe by endpoint
pushRoutes.delete("/subscribe", unsubscribeByEndpoint);

// GET /api/push/subscriptions - List user's push subscriptions
pushRoutes.get("/subscriptions", listPushSubscriptions);

// DELETE /api/push/subscriptions/:id - Remove specific subscription
pushRoutes.delete("/subscriptions/:id", deletePushSubscription);

export { pushRoutes };
