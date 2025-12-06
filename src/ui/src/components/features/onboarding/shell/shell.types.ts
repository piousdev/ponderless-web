import type { ReactNode } from "react";

/**
 * Individual question within an onboarding section
 */
export interface OnboardingQuestion {
	readonly id: string;
}

/**
 * Onboarding section containing one or more questions
 */
export interface OnboardingSection {
	readonly id: string;
	readonly title: string;
	readonly questions: readonly OnboardingQuestion[];
}

/**
 * Current position in the onboarding flow
 */
export interface OnboardingPosition {
	/** Current section index (0-based) */
	readonly sectionIndex: number;
	/** Current question index within section (0-based) */
	readonly questionIndex: number;
}

/**
 * Props for the Shell component
 */
export interface ShellProps {
	/** Array of section definitions */
	readonly sections: readonly OnboardingSection[];
	/** Current position in the flow */
	readonly position: OnboardingPosition;
	/** Content to render for current question */
	readonly children: ReactNode;
	/** Callback when navigation is requested */
	readonly onNavigate?: (position: OnboardingPosition) => void;
	/** Whether navigation between steps is allowed */
	readonly allowNavigation?: boolean;
	/** Additional className for the container */
	readonly className?: string;
}

/**
 * Legacy step definition for backwards compatibility
 * @deprecated Use OnboardingSection instead
 */
export interface OnboardingStep {
	readonly id: string;
	readonly title: string;
	readonly description?: string;
}
