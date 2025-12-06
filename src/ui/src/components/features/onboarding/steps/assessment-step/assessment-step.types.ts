import type { StepProps } from "../step.types";

/**
 * Props for the AssessmentStep component
 */
export interface AssessmentStepProps extends StepProps {
	/**
	 * Callback when assessment is started
	 */
	readonly onStartAssessment?: () => void;
}
