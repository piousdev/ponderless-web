import type { Context } from "hono";
import { auth } from "../../../lib/auth";
import type { AuthVariables } from "../../../lib/auth/middleware";
import { ChangeEmailSchema } from "../../../lib/validations/user";

/**
 * PATCH /api/users/me/email - Request email change.
 * Uses better-auth's built-in email change flow with verification.
 */
export async function changeEmail(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		return c.json({ error: "Invalid JSON body" }, 400);
	}

	const parseResult = ChangeEmailSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { newEmail, callbackURL } = parseResult.data;

	// Check if email is already in use
	// This is handled by better-auth, but we can do a pre-check
	try {
		// Use better-auth's changeEmail functionality
		// This will send a verification email to the new address
		const _result = await auth.api.changeEmail({
			body: {
				newEmail,
				callbackURL: callbackURL || `${c.req.url.split("/api")[0]}/auth/verify-email`,
			},
			headers: c.req.raw.headers,
		});

		return c.json({
			success: true,
			message: "Verification email sent to new address. Please check your inbox.",
		});
	} catch (error) {
		// Handle better-auth specific errors
		if (error instanceof Error) {
			if (error.message.includes("already in use") || error.message.includes("already exists")) {
				return c.json({ error: "Email address is already in use" }, 409);
			}
			return c.json({ error: error.message }, 400);
		}
		return c.json({ error: "Failed to initiate email change" }, 500);
	}
}
