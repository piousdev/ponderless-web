import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { createExerciseSession } from "./create";
import { getActiveSession, getExerciseSession } from "./get";
import { listExerciseSessions } from "./list";
import { updateExerciseSession } from "./update";

const exerciseSessionsRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes in this group require authentication
exerciseSessionsRoutes.use("*", requireAuth);

// POST /api/exercise-sessions - Create a new session
exerciseSessionsRoutes.post("/", createExerciseSession);

// GET /api/exercise-sessions - List sessions with pagination
exerciseSessionsRoutes.get("/", listExerciseSessions);

// GET /api/exercise-sessions/active - Get active session for resumption
exerciseSessionsRoutes.get("/active", getActiveSession);

// GET /api/exercise-sessions/:id - Get a single session with exercises
exerciseSessionsRoutes.get("/:id", getExerciseSession);

// PATCH /api/exercise-sessions/:id - Update a session
exerciseSessionsRoutes.patch("/:id", updateExerciseSession);

export { exerciseSessionsRoutes };
