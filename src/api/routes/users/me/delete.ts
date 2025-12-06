import type { Context } from "hono";
import { auth } from "../../../lib/auth";
import type { AuthVariables } from "../../../lib/auth/middleware";
import { RequestDataDeletionSchema } from "../../../lib/validations/user";

/**
 * DELETE /api/users/me - Delete user account.
 * Uses better-auth's built-in deleteUser functionality with verification.
 */
export async function deleteCurrentUser(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		// Body is optional for deletion
		body = {};
	}

	const parseResult = RequestDataDeletionSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { callbackURL } = parseResult.data;

	try {
		// Use better-auth's deleteUser functionality
		// This will send a verification email before deletion
		const _result = await auth.api.deleteUser({
			body: {
				callbackURL: callbackURL || `${c.req.url.split("/api")[0]}/goodbye`,
			},
			headers: c.req.raw.headers,
		});

		return c.json({
			success: true,
			message: "Account deletion initiated. Please check your email for verification.",
		});
	} catch (error) {
		if (error instanceof Error) {
			return c.json({ error: error.message }, 400);
		}
		return c.json({ error: "Failed to initiate account deletion" }, 500);
	}
}
