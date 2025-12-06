import type { Module } from "@/lib/api";
import type { StepProps } from "../step.types";

/**
 * Props for the GoalsStep component
 */
export interface GoalsStepProps extends StepProps {
	/** Available modules to select from */
	readonly modules?: readonly Module[];
	/** Whether modules are loading */
	readonly isLoadingModules?: boolean;
}

/**
 * Outcome goal option
 */
export interface OutcomeGoalOption {
	readonly id: string;
	readonly label: string;
	readonly description: string;
	readonly icon: string;
}
