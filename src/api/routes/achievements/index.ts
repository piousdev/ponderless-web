import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth, sessionMiddleware } from "../../lib/auth/middleware";
import { claimAchievement } from "./claim";
import { listEarnedAchievements } from "./earned";
import { getAchievementBySlug } from "./get";
import { listInProgressAchievements } from "./in-progress";
import { listAchievements } from "./list";

const achievementsRoutes = new Hono<{ Variables: AuthVariables }>();

// Session middleware for optional auth on public endpoints
achievementsRoutes.use("*", sessionMiddleware);

// GET /api/achievements - List all achievements (public, with user progress if authenticated)
achievementsRoutes.get("/", listAchievements);

// GET /api/achievements/earned - List user's earned achievements (requires auth)
achievementsRoutes.get("/earned", requireAuth, listEarnedAchievements);

// GET /api/achievements/in-progress - List user's in-progress achievements (requires auth)
achievementsRoutes.get("/in-progress", requireAuth, listInProgressAchievements);

// GET /api/achievements/:slug - Get a single achievement by slug (public, with user progress if authenticated)
achievementsRoutes.get("/:slug", getAchievementBySlug);

// POST /api/achievements/:id/claim - Claim achievement reward (requires auth)
achievementsRoutes.post("/:id/claim", requireAuth, claimAchievement);

export { achievementsRoutes };
