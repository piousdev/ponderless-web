import type { Context } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";

/**
 * GET /api/me - Returns the current authenticated user.
 * Requires authentication via requireAuth middleware.
 */
export function getMe(c: Context<{ Variables: AuthVariables }>): Response {
	const user = c.get("user");

	return c.json({
		id: user?.id,
		email: user?.email,
		name: user?.name,
		emailVerified: user?.emailVerified,
		image: user?.image,
		createdAt: user?.createdAt,
		updatedAt: user?.updatedAt,
	});
}
