import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { session } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";

/**
 * Response type for session list
 */
interface SessionResponse {
	readonly id: string;
	readonly ipAddress: string | null;
	readonly userAgent: string | null;
	readonly createdAt: Date;
	readonly expiresAt: Date;
	readonly isCurrent: boolean;
}

/**
 * GET /api/sessions - List all active sessions for the current user.
 * Returns session metadata including device info and current session indicator.
 */
export async function getSessions(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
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

	const response: readonly SessionResponse[] = sessions.map((s) => ({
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
}
