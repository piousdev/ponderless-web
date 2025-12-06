import { and, eq, ne } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { session } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { UUIDSchema } from "../../lib/validations/auth";

/**
 * DELETE /api/sessions - Revoke all sessions except the current one.
 * This is a security feature to sign out from all other devices.
 */
export async function deleteAllSessions(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const user = c.get("user");
	const currentSession = c.get("session");

	if (!user || !currentSession) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const _result = await db
		.delete(session)
		.where(and(eq(session.userId, user.id), ne(session.id, currentSession.id)));

	return c.json({
		success: true,
		message: "All other sessions have been revoked",
	});
}

/**
 * DELETE /api/sessions/:id - Revoke a specific session by ID.
 * Cannot revoke the current session (use logout instead).
 */
export async function deleteSession(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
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
}
