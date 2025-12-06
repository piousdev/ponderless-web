import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { type BillingVariables, loadSubscription } from "../../middleware/billing";
import { getDailyHistory, getDailyHistoryByDate } from "./history";
import { skipAssignment } from "./skip";
import { getStreak } from "./streak";
import { getTodayAssignment } from "./today";

const dailyRoutes = new Hono<{ Variables: AuthVariables & BillingVariables }>();

// All daily routes require authentication
dailyRoutes.use("*", requireAuth);
dailyRoutes.use("*", loadSubscription);

// GET /api/daily - Get today's assignment(s)
dailyRoutes.get("/", getTodayAssignment);

// GET /api/daily/streak - Get streak information
dailyRoutes.get("/streak", getStreak);

// GET /api/daily/history - Get past assignments
dailyRoutes.get("/history", getDailyHistory);

// GET /api/daily/history/:date - Get assignment for specific date
dailyRoutes.get("/history/:date", getDailyHistoryByDate);

// POST /api/daily/:id/skip - Skip an assignment
dailyRoutes.post("/:id/skip", skipAssignment);

export { dailyRoutes };
