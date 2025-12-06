import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../../../db";
import { userProfile } from "../../../../db/schema";
import type { AuthVariables } from "../../../../lib/auth/middleware";
import { UpdateProfileExtendedSchema } from "../../../../lib/validations/user";

/**
 * PATCH /api/users/me/profile - Update extended profile (timezone, locale, country).
 */
export async function updateProfile(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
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

	const parseResult = UpdateProfileExtendedSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { timezone, locale, country } = parseResult.data;

	// Build update object with only provided fields
	const updateData: {
		timezone?: string;
		locale?: string;
		country?: string | null;
		updatedAt: Date;
	} = {
		updatedAt: new Date(),
	};

	if (timezone !== undefined) {
		updateData.timezone = timezone;
	}
	if (locale !== undefined) {
		updateData.locale = locale;
	}
	if (country !== undefined) {
		updateData.country = country;
	}

	// Check if profile exists
	const existingProfile = await db
		.select({ id: userProfile.id })
		.from(userProfile)
		.where(eq(userProfile.userId, currentUser.id))
		.limit(1);

	let updatedProfile;

	if (existingProfile.length === 0) {
		// Create new profile with provided values
		[updatedProfile] = await db
			.insert(userProfile)
			.values({
				userId: currentUser.id,
				...updateData,
			})
			.returning();
	} else {
		// Update existing profile
		[updatedProfile] = await db
			.update(userProfile)
			.set(updateData)
			.where(eq(userProfile.userId, currentUser.id))
			.returning();
	}

	return c.json({
		success: true,
		profile: updatedProfile,
	});
}
