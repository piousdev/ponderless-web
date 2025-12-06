import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { account, user } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { DeleteAccountSchema } from "../../lib/validations/auth";

/**
 * DELETE /api/account - Delete user account.
 * Requires password confirmation and "DELETE" confirmation text.
 * This is a destructive action that cannot be undone.
 */
export async function deleteAccount(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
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

	const parseResult = DeleteAccountSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { password } = parseResult.data;

	// Find the credential account to verify password
	const credentialAccounts = await db
		.select({ password: account.password })
		.from(account)
		.where(eq(account.userId, currentUser.id))
		.limit(1);

	const credentialAccount = credentialAccounts[0];

	// If user has credential account, verify password
	if (credentialAccount?.password) {
		const isValid = await Bun.password.verify(password, credentialAccount.password);
		if (!isValid) {
			return c.json({ error: "Invalid password" }, 401);
		}
	} else {
		// OAuth-only account - still require the password field but can't verify
		// This is a security measure to prevent accidental deletion
		return c.json(
			{
				error: "Cannot delete OAuth-only account via this endpoint. Please contact support.",
			},
			400
		);
	}

	// Delete the user - cascade will handle related records
	await db.delete(user).where(eq(user.id, currentUser.id));

	return c.json({
		success: true,
		message: "Account deleted successfully",
	});
}
