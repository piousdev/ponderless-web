import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../../../db";
import { userProfile } from "../../../../db/schema";
import type { AuthVariables } from "../../../../lib/auth/middleware";
import { type OnboardingData, UpdateOnboardingSchema } from "../../../../lib/validations/user";

/**
 * PATCH /api/users/me/profile/onboarding - Update onboarding step and data.
 */
export async function updateOnboarding(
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

	const parseResult = UpdateOnboardingSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { step, data } = parseResult.data;

	// Get existing profile
	const existingProfiles = await db
		.select()
		.from(userProfile)
		.where(eq(userProfile.userId, currentUser.id))
		.limit(1);

	const existingProfile = existingProfiles[0];

	// Build update object
	const updateData: {
		onboardingStep?: number;
		onboardingData?: OnboardingData;
		updatedAt: Date;
	} = {
		updatedAt: new Date(),
	};

	if (step !== undefined) {
		updateData.onboardingStep = step;
	}

	if (data !== undefined) {
		// Merge with existing data
		const existingData = (existingProfile?.onboardingData as OnboardingData) || {};
		updateData.onboardingData = { ...existingData, ...data };
	}

	let updatedProfile;

	if (!existingProfile) {
		// Create new profile
		[updatedProfile] = await db
			.insert(userProfile)
			.values({
				userId: currentUser.id,
				onboardingStep: step ?? 0,
				onboardingData: data ?? null,
			})
			.returning({
				onboardingStep: userProfile.onboardingStep,
				onboardingData: userProfile.onboardingData,
				onboardingCompletedAt: userProfile.onboardingCompletedAt,
			});
	} else {
		// Update existing
		[updatedProfile] = await db
			.update(userProfile)
			.set(updateData)
			.where(eq(userProfile.userId, currentUser.id))
			.returning({
				onboardingStep: userProfile.onboardingStep,
				onboardingData: userProfile.onboardingData,
				onboardingCompletedAt: userProfile.onboardingCompletedAt,
			});
	}

	return c.json({
		success: true,
		onboarding: updatedProfile,
	});
}

/**
 * POST /api/users/me/profile/onboarding/complete - Mark onboarding as complete.
 */
export async function completeOnboarding(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Check if profile exists
	const existingProfiles = await db
		.select({ id: userProfile.id, onboardingCompletedAt: userProfile.onboardingCompletedAt })
		.from(userProfile)
		.where(eq(userProfile.userId, currentUser.id))
		.limit(1);

	const existingProfile = existingProfiles[0];

	if (existingProfile?.onboardingCompletedAt) {
		return c.json({
			success: true,
			message: "Onboarding already completed",
			completedAt: existingProfile.onboardingCompletedAt,
		});
	}

	const now = new Date();

	let updatedProfile;

	if (!existingProfile) {
		// Create new profile with onboarding completed
		[updatedProfile] = await db
			.insert(userProfile)
			.values({
				userId: currentUser.id,
				onboardingCompletedAt: now,
			})
			.returning({
				onboardingStep: userProfile.onboardingStep,
				onboardingData: userProfile.onboardingData,
				onboardingCompletedAt: userProfile.onboardingCompletedAt,
			});
	} else {
		// Update existing
		[updatedProfile] = await db
			.update(userProfile)
			.set({
				onboardingCompletedAt: now,
				updatedAt: now,
			})
			.where(eq(userProfile.userId, currentUser.id))
			.returning({
				onboardingStep: userProfile.onboardingStep,
				onboardingData: userProfile.onboardingData,
				onboardingCompletedAt: userProfile.onboardingCompletedAt,
			});
	}

	return c.json({
		success: true,
		message: "Onboarding completed",
		onboarding: updatedProfile,
	});
}
