import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { sessionMiddleware } from "../../lib/auth/middleware";
import { type BillingVariables, loadSubscription } from "../../middleware/billing";
import { getExerciseById, listExercises } from "./get";

const exercisesRoutes = new Hono<{ Variables: AuthVariables & BillingVariables }>();

// Apply session middleware to load user info for optional auth
exercisesRoutes.use("*", sessionMiddleware);
exercisesRoutes.use("*", loadSubscription);

// GET /api/exercises - List exercises (filterable)
exercisesRoutes.get("/", listExercises);

// GET /api/exercises/:id - Get single exercise by ID
exercisesRoutes.get("/:id", getExerciseById);

export { exercisesRoutes };
