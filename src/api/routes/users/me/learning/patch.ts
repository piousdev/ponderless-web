import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../../../db";
import { userProfile } from "../../../../db/schema";
import type { AuthVariables } from "../../../../lib/auth/middleware";
import { UpdateLearningPreferencesSchema } from "../../../../lib/validations/user";

/**
 * PATCH /api/users/me/learning - Update learning preferences.
 */
export async function updateLearningPreferences(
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
		return c.json({ error: "Invalid JSON body" }, 400);
	}

	const parseResult = UpdateLearningPreferencesSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { preferredDifficulty, dailyGoalMinutes, focusModules } = parseResult.data;

	// Build update object with only provided fields
	const updateData: {
		preferredDifficulty?: string;
		dailyGoalMinutes?: number;
		focusModules?: string[];
		updatedAt: Date;
	} = {
		updatedAt: new Date(),
	};

	if (preferredDifficulty !== undefined) {
		updateData.preferredDifficulty = preferredDifficulty;
	}
	if (dailyGoalMinutes !== undefined) {
		updateData.dailyGoalMinutes = dailyGoalMinutes;
	}
	if (focusModules !== undefined) {
		updateData.focusModules = focusModules;
	}

	// Check if profile exists
	const existingProfile = await db
		.select({ id: userProfile.id })
		.from(userProfile)
		.where(eq(userProfile.userId, currentUser.id))
		.limit(1);

	let updatedPreferences;

	if (existingProfile.length === 0) {
		// Create new profile with provided values
		[updatedPreferences] = await db
			.insert(userProfile)
			.values({
				userId: currentUser.id,
				...updateData,
			})
			.returning({
				preferredDifficulty: userProfile.preferredDifficulty,
				dailyGoalMinutes: userProfile.dailyGoalMinutes,
				focusModules: userProfile.focusModules,
			});
	} else {
		// Update existing profile
		[updatedPreferences] = await db
			.update(userProfile)
			.set(updateData)
			.where(eq(userProfile.userId, currentUser.id))
			.returning({
				preferredDifficulty: userProfile.preferredDifficulty,
				dailyGoalMinutes: userProfile.dailyGoalMinutes,
				focusModules: userProfile.focusModules,
			});
	}

	return c.json({
		success: true,
		preferences: updatedPreferences,
	});
}
