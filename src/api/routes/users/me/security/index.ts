import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../../../db";
import { account, session, twoFactor } from "../../../../db/schema";
import { auth } from "../../../../lib/auth";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { PasswordCheckSchema, SetPasswordSchema } from "../../../../lib/validations/user";

const securityRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
securityRoutes.use("*", requireAuth);

/**
 * GET /api/users/me/security - Get security settings.
 * Returns 2FA status, linked accounts, active sessions count.
 */
securityRoutes.get("/", async (c) => {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get 2FA status - if a record exists, 2FA is enabled
	const twoFactorData = await db
		.select({
			id: twoFactor.id,
			backupCodes: twoFactor.backupCodes,
		})
		.from(twoFactor)
		.where(eq(twoFactor.userId, currentUser.id))
		.limit(1);

	// Get linked accounts (including credential account with password)
	const linkedAccounts = await db
		.select({
			providerId: account.providerId,
			password: account.password,
		})
		.from(account)
		.where(eq(account.userId, currentUser.id));

	// Check if user has a credential (password) account
	const hasPassword = linkedAccounts.some((a) => a.providerId === "credential" && !!a.password);

	// Get active sessions count
	const sessions = await db
		.select({ id: session.id })
		.from(session)
		.where(eq(session.userId, currentUser.id));

	const twoFactorRecord = twoFactorData[0];

	// Count used backup codes (assuming format is JSON array with used ones removed)
	let backupCodesRemaining = 0;
	if (twoFactorRecord?.backupCodes) {
		try {
			const codes = JSON.parse(twoFactorRecord.backupCodes);
			backupCodesRemaining = Array.isArray(codes) ? codes.length : 0;
		} catch {
			backupCodesRemaining = 0;
		}
	}

	return c.json({
		security: {
			twoFactorEnabled: !!twoFactorRecord,
			backupCodesRemaining,
			hasPassword,
			linkedProviders: linkedAccounts.map((a) => a.providerId),
			activeSessionsCount: sessions.length,
			emailVerified: currentUser.emailVerified,
		},
	});
});

/**
 * POST /api/users/me/security/password-check - Verify current password.
 * Useful for confirming identity before sensitive operations.
 */
securityRoutes.post("/password-check", async (c) => {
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

	const parseResult = PasswordCheckSchema.safeParse(body);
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

	if (!credentialAccount || !credentialAccount.password) {
		return c.json({ error: "No password set for this account (OAuth only)" }, 400);
	}

	const isValid = await Bun.password.verify(password, credentialAccount.password);

	if (!isValid) {
		return c.json({ error: "Invalid password" }, 401);
	}

	return c.json({
		success: true,
		verified: true,
	});
});

/**
 * POST /api/users/me/security/set-password - Set password for OAuth-only users.
 * Allows users who signed up via social login to add a password credential.
 */
securityRoutes.post("/set-password", async (c) => {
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

	const parseResult = SetPasswordSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	// Check if user already has a password
	const existingCredential = await db
		.select({ password: account.password })
		.from(account)
		.where(eq(account.userId, currentUser.id))
		.limit(1);

	const hasPassword = existingCredential.some((a) => !!a.password);

	if (hasPassword) {
		return c.json({ error: "Password already set. Use change password instead." }, 400);
	}

	// Use better-auth's setPassword API
	try {
		await auth.api.setPassword({
			body: { newPassword: parseResult.data.newPassword },
			headers: c.req.raw.headers,
		});

		return c.json({
			success: true,
			message: "Password set successfully",
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : "Failed to set password";
		return c.json({ error: message }, 500);
	}
});

export { securityRoutes };
