import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { type BillingVariables, loadSubscription } from "../../middleware/billing";
import { getStreakCalendar } from "./calendar";
import { getStreak } from "./get-streak";
import { getStreakHistory } from "./history";
import { getTokenHistory, getTokens } from "./tokens";
import { useFreezeToken } from "./use-freeze";

const streaksRoutes = new Hono<{ Variables: AuthVariables & BillingVariables }>();

// All streak routes require authentication
streaksRoutes.use("*", requireAuth);
streaksRoutes.use("*", loadSubscription);

// GET /api/streaks - Get current streak information
streaksRoutes.get("/", getStreak);

// POST /api/streaks/freeze - Use a freeze token
streaksRoutes.post("/freeze", useFreezeToken);

// GET /api/streaks/history - Get streak history
streaksRoutes.get("/history", getStreakHistory);

// GET /api/streaks/calendar - Get completion calendar for heatmap
streaksRoutes.get("/calendar", getStreakCalendar);

// GET /api/streaks/tokens - Get available freeze tokens
streaksRoutes.get("/tokens", getTokens);

// GET /api/streaks/tokens/history - Get token transaction history
streaksRoutes.get("/tokens/history", getTokenHistory);

export { streaksRoutes };
