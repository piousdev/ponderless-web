import { and, eq, ne } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../../../db";
import { session } from "../../../../db/schema";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { UUIDSchema } from "../../../../lib/validations/auth";

const sessionsRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
sessionsRoutes.use("*", requireAuth);

/**
 * GET /api/users/me/sessions - List all active sessions.
 */
sessionsRoutes.get("/", async (c) => {
	const user = c.get("user");
	const currentSession = c.get("session");

	if (!user || !currentSession) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const sessions = await db
		.select({
			id: session.id,
			ipAddress: session.ipAddress,
			userAgent: session.userAgent,
			createdAt: session.createdAt,
			expiresAt: session.expiresAt,
		})
		.from(session)
		.where(eq(session.userId, user.id));

	const response = sessions.map((s) => ({
		id: s.id,
		ipAddress: s.ipAddress,
		userAgent: s.userAgent,
		createdAt: s.createdAt,
		expiresAt: s.expiresAt,
		isCurrent: s.id === currentSession.id,
	}));

	return c.json({
		sessions: response,
		total: response.length,
	});
});

/**
 * DELETE /api/users/me/sessions - Revoke all sessions except current.
 */
sessionsRoutes.delete("/", async (c) => {
	const user = c.get("user");
	const currentSession = c.get("session");

	if (!user || !currentSession) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	await db
		.delete(session)
		.where(and(eq(session.userId, user.id), ne(session.id, currentSession.id)));

	return c.json({
		success: true,
		message: "All other sessions have been revoked",
	});
});

/**
 * DELETE /api/users/me/sessions/:id - Revoke specific session.
 */
sessionsRoutes.delete("/:id", async (c) => {
	const user = c.get("user");
	const currentSession = c.get("session");
	const sessionId = c.req.param("id");

	if (!user || !currentSession) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate session ID format
	const parseResult = UUIDSchema.safeParse(sessionId);
	if (!parseResult.success) {
		return c.json({ error: "Invalid session ID format" }, 400);
	}

	// Cannot revoke current session
	if (sessionId === currentSession.id) {
		return c.json({ error: "Cannot revoke current session. Use logout instead." }, 400);
	}

	// Check if session exists and belongs to user
	const existingSession = await db
		.select({ id: session.id })
		.from(session)
		.where(and(eq(session.id, sessionId), eq(session.userId, user.id)))
		.limit(1);

	if (existingSession.length === 0) {
		return c.json({ error: "Session not found" }, 404);
	}

	await db.delete(session).where(eq(session.id, sessionId));

	return c.json({
		success: true,
		message: "Session revoked successfully",
	});
});

export { sessionsRoutes };
