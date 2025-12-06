/**
 * Onboarding step identifiers
 */
export type OnboardingStepId = "welcome" | "goals" | "preferences" | "assessment";

/**
 * Learning style options
 */
export type LearningStyle = "visual" | "text" | "mixed";

/**
 * Learning pace options
 */
export type LearningPace = "self_paced" | "scheduled";

/**
 * Experience level options
 */
export type ExperienceLevel = "beginner" | "intermediate" | "advanced";

/**
 * Outcome goal options
 */
export type OutcomeGoal =
	| "improve_focus"
	| "brain_fitness"
	| "compete"
	| "academic"
	| "professional"
	| "fun";

/**
 * Onboarding data stored in userProfile.onboardingData
 */
export type OnboardingData = Readonly<{
	/** Selected learning module IDs */
	goals?: readonly string[];
	/** Selected outcome goals */
	outcomeGoals?: readonly OutcomeGoal[];
	/** Self-assessed experience level */
	experienceLevel?: ExperienceLevel;
	/** Preferred learning style */
	learningStyle?: LearningStyle;
	/** Preferred learning pace */
	learningPace?: LearningPace;
	/** Daily time commitment in minutes */
	availableTime?: number;
	/** Preferred difficulty level */
	preferredDifficulty?: "easy" | "medium" | "hard" | "adaptive";
	/** Whether user skipped assessment */
	assessmentSkipped?: boolean;
	/** Assessment completion timestamp */
	assessmentCompletedAt?: string;
}>;

/**
 * Onboarding state from API
 */
export type OnboardingState = Readonly<{
	/** Current step number (0-4) */
	onboardingStep: number;
	/** Onboarding data collected so far */
	onboardingData: OnboardingData | null;
	/** When onboarding was completed */
	onboardingCompletedAt: string | null;
}>;

/**
 * Response from GET /api/users/me/profile
 */
export type ProfileResponse = Readonly<{
	success: true;
	profile: Readonly<{
		id: string;
		userId: string;
		timezone: string;
		locale: string;
		country: string | null;
		onboardingStep: number;
		onboardingData: OnboardingData | null;
		onboardingCompletedAt: string | null;
		dailyReminderEnabled: boolean;
		dailyReminderTime: string;
		weekendRemindersEnabled: boolean;
		emailNotificationsEnabled: boolean;
		pushNotificationsEnabled: boolean;
		preferredDifficulty: string;
		dailyGoalMinutes: number;
		focusModules: readonly string[];
	}>;
}>;

/**
 * Request body for PATCH /api/users/me/profile/onboarding
 */
export type UpdateOnboardingRequest = Readonly<{
	/** Step number to set (0-4) */
	step?: number;
	/** Partial onboarding data to merge */
	data?: Partial<OnboardingData>;
}>;

/**
 * Response from PATCH /api/users/me/profile/onboarding
 */
export type UpdateOnboardingResponse = Readonly<{
	success: true;
	onboarding: OnboardingState;
}>;

/**
 * Response from POST /api/users/me/profile/onboarding/complete
 */
export type CompleteOnboardingResponse = Readonly<{
	success: true;
	message: string;
	onboarding?: OnboardingState;
	completedAt?: string;
}>;
