import type { OnboardingData } from "@/lib/api";

/**
 * Common props for all onboarding step components
 */
export interface StepProps {
	/** Callback when user wants to proceed to next step */
	readonly onNext: (data?: Partial<OnboardingData>) => void;
	/** Callback when user wants to skip this step */
	readonly onSkip: () => void;
	/** Callback when user wants to go back */
	readonly onBack?: () => void;
	/** Whether the step actions are disabled (e.g., during submission) */
	readonly isSubmitting?: boolean;
	/** Previously collected onboarding data */
	readonly existingData?: OnboardingData | null;
}
