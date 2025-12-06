import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { getModuleStats } from "./modules";
import { getMonthlyStats } from "./monthly";
import { getStatsOverview } from "./overview";
import { getWeeklyStats } from "./weekly";

const statsRoutes = new Hono<{ Variables: AuthVariables }>();

// All stats routes require authentication
statsRoutes.use("*", requireAuth);

// GET /api/stats/overview - Get overall statistics
statsRoutes.get("/overview", getStatsOverview);

// GET /api/stats/weekly - Get weekly statistics
statsRoutes.get("/weekly", getWeeklyStats);

// GET /api/stats/monthly - Get monthly statistics with trends
statsRoutes.get("/monthly", getMonthlyStats);

// GET /api/stats/modules - Get per-module statistics
statsRoutes.get("/modules", getModuleStats);

export { statsRoutes };
