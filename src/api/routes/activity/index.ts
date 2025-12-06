import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { getActivityByDate } from "./by-date";
import { getCurrentActivity } from "./current";
import { listActivity } from "./list";

const activityRoutes = new Hono<{ Variables: AuthVariables }>();

// All activity routes require authentication
activityRoutes.use("*", requireAuth);

// GET /api/activity - List activity history
activityRoutes.get("/", listActivity);

// GET /api/activity/current - Get today's activity
activityRoutes.get("/current", getCurrentActivity);

// GET /api/activity/:date - Get activity for specific date
activityRoutes.get("/:date", getActivityByDate);

export { activityRoutes };
