import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { createAttempt } from "./create";
import { getAttempt } from "./get";
import { listAttempts } from "./list";
import { updateAttempt } from "./update";

const attemptsRoutes = new Hono<{ Variables: AuthVariables }>();

// All attempts routes require authentication
attemptsRoutes.use("*", requireAuth);

// POST /api/attempts - Start a new attempt
attemptsRoutes.post("/", createAttempt);

// GET /api/attempts - List attempts with filters
attemptsRoutes.get("/", listAttempts);

// GET /api/attempts/:id - Get a single attempt
attemptsRoutes.get("/:id", getAttempt);

// PATCH /api/attempts/:id - Update an attempt (progress, complete, skip)
attemptsRoutes.patch("/:id", updateAttempt);

export { attemptsRoutes };
