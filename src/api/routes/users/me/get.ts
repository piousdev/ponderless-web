import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../../db";
import { user, userProfile } from "../../../db/schema";
import type { AuthVariables } from "../../../lib/auth/middleware";

/**
 * GET /api/users/me - Get current user with profile.
 * Returns user data and associated profile information.
 */
export async function getCurrentUser(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Get user with profile
	const userData = await db
		.select({
			id: user.id,
			email: user.email,
			emailVerified: user.emailVerified,
			name: user.name,
			image: user.image,
			role: user.role,
			createdAt: user.createdAt,
			updatedAt: user.updatedAt,
		})
		.from(user)
		.where(eq(user.id, currentUser.id))
		.limit(1);

	if (userData.length === 0) {
		return c.json({ error: "User not found" }, 404);
	}

	// Get profile data
	const profileData = await db
		.select({
			timezone: userProfile.timezone,
			locale: userProfile.locale,
			country: userProfile.country,
			onboardingCompletedAt: userProfile.onboardingCompletedAt,
			onboardingStep: userProfile.onboardingStep,
		})
		.from(userProfile)
		.where(eq(userProfile.userId, currentUser.id))
		.limit(1);

	return c.json({
		user: userData[0],
		profile: profileData[0] || null,
	});
}
