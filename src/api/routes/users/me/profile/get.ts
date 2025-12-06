import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../../../db";
import { userProfile } from "../../../../db/schema";
import type { AuthVariables } from "../../../../lib/auth/middleware";

/**
 * GET /api/users/me/profile - Get full profile with preferences.
 */
export async function getProfile(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const profiles = await db
		.select()
		.from(userProfile)
		.where(eq(userProfile.userId, currentUser.id))
		.limit(1);

	const profile = profiles[0];

	if (!profile) {
		// Create default profile if it doesn't exist
		const [newProfile] = await db
			.insert(userProfile)
			.values({
				userId: currentUser.id,
			})
			.returning();

		return c.json({ profile: newProfile });
	}

	return c.json({ profile });
}
