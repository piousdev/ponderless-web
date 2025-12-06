import type { Context, MiddlewareHandler, Next } from "hono";

import { auth } from "./index";

type SessionUser = typeof auth.$Infer.Session.user;
type SessionData = typeof auth.$Infer.Session.session;

/**
 * Type definition for Hono context variables set by auth middleware.
 */
export type AuthVariables = {
	user: SessionUser | null;
	session: SessionData | null;
};

/**
 * Middleware that extracts session and user from request headers.
 * Sets `user` and `session` on the Hono context for downstream handlers.
 */
export const sessionMiddleware: MiddlewareHandler<{
	Variables: AuthVariables;
}> = async (c: Context, next: Next) => {
	const session = await auth.api.getSession({ headers: c.req.raw.headers });

	if (!session) {
		c.set("user", null);
		c.set("session", null);
		await next();
		return;
	}

	c.set("user", session.user);
	c.set("session", session.session);
	await next();
};

/**
 * Middleware that requires authentication.
 * Returns 401 if no session is present.
 */
export const requireAuth: MiddlewareHandler<{
	Variables: AuthVariables;
}> = async (c: Context, next: Next) => {
	const session = await auth.api.getSession({ headers: c.req.raw.headers });

	if (!session) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	c.set("user", session.user);
	c.set("session", session.session);
	await next();
};

/**
 * Handler for Better Auth routes.
 * Mount this at /api/auth/* in your Hono app.
 */
export const authHandler = (c: Context) => {
	return auth.handler(c.req.raw);
};
