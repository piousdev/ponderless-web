import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../../../db";
import { userProfile } from "../../../../db/schema";
import type { AuthVariables } from "../../../../lib/auth/middleware";

/**
 * GET /api/users/me/learning - Get learning preferences.
 */
export async function getLearningPreferences(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const profiles = await db
		.select({
			preferredDifficulty: userProfile.preferredDifficulty,
			dailyGoalMinutes: userProfile.dailyGoalMinutes,
			focusModules: userProfile.focusModules,
		})
		.from(userProfile)
		.where(eq(userProfile.userId, currentUser.id))
		.limit(1);

	const profile = profiles[0];

	if (!profile) {
		// Return defaults if no profile exists
		return c.json({
			preferences: {
				preferredDifficulty: "adaptive",
				dailyGoalMinutes: 2,
				focusModules: [],
			},
		});
	}

	return c.json({ preferences: profile });
}
