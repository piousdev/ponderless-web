import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { account } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";

/**
 * Response type for linked accounts
 */
interface LinkedAccountResponse {
	readonly id: string;
	readonly provider: string;
	readonly providerId: string;
	readonly createdAt: Date;
}

/**
 * GET /api/account/linked - List all linked OAuth accounts for the current user.
 */
export async function getLinkedAccounts(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const accounts = await db
		.select({
			id: account.id,
			provider: account.providerId,
			providerId: account.accountId,
			createdAt: account.createdAt,
		})
		.from(account)
		.where(eq(account.userId, user.id));

	// Filter out the "credential" provider (email/password)
	const linkedAccounts: readonly LinkedAccountResponse[] = accounts
		.filter((a) => a.provider !== "credential")
		.map((a) => ({
			id: a.id,
			provider: a.provider,
			providerId: a.providerId,
			createdAt: a.createdAt,
		}));

	return c.json({
		accounts: linkedAccounts,
		total: linkedAccounts.length,
	});
}
