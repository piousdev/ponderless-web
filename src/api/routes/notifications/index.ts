import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../lib/auth/middleware";
import { dismissNotification } from "./delete";
import { getUnreadCount, listNotifications } from "./get";
import { markAllAsRead, markAsRead } from "./post";

const notificationsRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
notificationsRoutes.use("*", requireAuth);

// GET /api/notifications - List notifications (paginated, unread first)
notificationsRoutes.get("/", listNotifications);

// GET /api/notifications/unread/count - Get unread count
notificationsRoutes.get("/unread/count", getUnreadCount);

// POST /api/notifications/:id/read - Mark single notification as read
notificationsRoutes.post("/:id/read", markAsRead);

// POST /api/notifications/read-all - Mark all notifications as read
notificationsRoutes.post("/read-all", markAllAsRead);

// DELETE /api/notifications/:id - Dismiss notification
notificationsRoutes.delete("/:id", dismissNotification);

export { notificationsRoutes };
