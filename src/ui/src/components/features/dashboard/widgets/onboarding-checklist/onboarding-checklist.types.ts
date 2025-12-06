import type { OnboardingData } from "@/lib/api";

/**
 * Onboarding checklist item
 */
export interface OnboardingChecklistItem {
	/** Step identifier */
	readonly id: string;
	/** Display label */
	readonly label: string;
	/** Whether step is completed */
	readonly completed: boolean;
	/** Whether step is the current one */
	readonly current: boolean;
}

/**
 * OnboardingChecklist component props
 */
export interface OnboardingChecklistProps {
	/** Onboarding data to determine step completion */
	readonly data: OnboardingData | null;
	/** Current onboarding step */
	readonly currentStep?: number;
	/** Whether the checklist is in loading state */
	readonly loading?: boolean;
	/** Callback when resume button is clicked */
	readonly onResume?: () => void;
	/** Additional class names */
	readonly className?: string;
}
