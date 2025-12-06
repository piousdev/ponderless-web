import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../lib/auth/middleware";
import { deleteAllSessions, deleteSession } from "./delete";
import { getSessions } from "./get";

const sessionsRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes in this group require authentication
sessionsRoutes.use("*", requireAuth);

// GET /api/sessions - List all active sessions
sessionsRoutes.get("/", getSessions);

// DELETE /api/sessions - Revoke all sessions except current
sessionsRoutes.delete("/", deleteAllSessions);

// DELETE /api/sessions/:id - Revoke specific session
sessionsRoutes.delete("/:id", deleteSession);

export { sessionsRoutes };
