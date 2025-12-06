import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { getNotificationHistory, getNotificationSettings } from "./get";
import { updateNotificationSettings } from "./patch";
import { sendTestNotification } from "./test";

const notificationsRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
notificationsRoutes.use("*", requireAuth);

// GET /api/users/me/notifications - Get notification settings
notificationsRoutes.get("/", getNotificationSettings);

// PATCH /api/users/me/notifications - Update notification settings
notificationsRoutes.patch("/", updateNotificationSettings);

// POST /api/users/me/notifications/test - Send test notification
notificationsRoutes.post("/test", sendTestNotification);

// GET /api/users/me/notifications/history - Get notification history
notificationsRoutes.get("/history", getNotificationHistory);

export { notificationsRoutes };
