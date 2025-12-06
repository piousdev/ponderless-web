import type { User } from "better-auth";
import type { Module, OnboardingData } from "@/lib/api";
import type { OnboardingPosition } from "../shell";

/**
 * Props for the OnboardingFlow component
 */
export interface OnboardingFlowProps {
	/** Current user */
	readonly user: User;
	/** User's existing onboarding data (if any) */
	readonly existingData?: OnboardingData | null;
	/** Available modules for goals selection */
	readonly modules?: readonly Module[];
	/** Whether modules are loading */
	readonly isLoadingModules?: boolean;
	/** Callback when onboarding is completed */
	readonly onComplete?: () => void;
	/** Initial position to start from */
	readonly initialPosition?: OnboardingPosition;
	/** Admin preview mode - doesn't save data */
	readonly previewMode?: boolean;
}

/**
 * Internal state for the onboarding flow
 */
export interface OnboardingFlowState {
	readonly position: OnboardingPosition;
	readonly pendingData: Partial<OnboardingData>;
}
