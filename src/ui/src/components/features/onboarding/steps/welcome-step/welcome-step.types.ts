import type { StepProps } from "../step.types";

/**
 * Props for the WelcomeStep component
 */
export interface WelcomeStepProps extends StepProps {
	/** User's display name for personalization */
	readonly userName?: string;
}
