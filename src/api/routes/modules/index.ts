import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth, sessionMiddleware } from "../../lib/auth/middleware";
import { type BillingVariables, loadSubscription } from "../../middleware/billing";
import { getAllModulesProgress } from "./all-progress";
import { getModuleExercises } from "./exercises";
import { getModuleBySlug, listModules } from "./get";
import { getModuleProgress } from "./progress";
import { getModuleProgressHistory } from "./progress-history";

const modulesRoutes = new Hono<{ Variables: AuthVariables & BillingVariables }>();

// Apply session middleware to load user info for optional auth
modulesRoutes.use("*", sessionMiddleware);
modulesRoutes.use("*", loadSubscription);

// Public endpoints (user info optional for progress)

// GET /api/modules - List all active modules
modulesRoutes.get("/", listModules);

// Protected endpoints (require authentication)

// GET /api/modules/progress - Get progress across all modules
modulesRoutes.get("/progress", requireAuth, getAllModulesProgress);

// GET /api/modules/:slug - Get single module by slug
modulesRoutes.get("/:slug", getModuleBySlug);

// GET /api/modules/:slug/exercises - List exercises for a module
modulesRoutes.get("/:slug/exercises", getModuleExercises);

// GET /api/modules/:slug/progress - Get user's progress in module
modulesRoutes.get("/:slug/progress", requireAuth, getModuleProgress);

// GET /api/modules/:slug/progress/history - Get historical progress data
modulesRoutes.get("/:slug/progress/history", requireAuth, getModuleProgressHistory);

export { modulesRoutes };
