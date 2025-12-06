import type { ExerciseRendererProps, ExerciseRendererRegistry } from "../exercise.types";

/**
 * Re-export common renderer types for convenience
 */
export type { ExerciseRendererProps, ExerciseRendererRegistry };

/**
 * Props for multiple choice renderer
 */
export interface MultipleChoiceRendererProps extends ExerciseRendererProps {
	/** Whether multiple selections are allowed */
	readonly multiSelect?: boolean;
}

/**
 * Props for open-ended renderer
 */
export interface OpenEndedRendererProps extends ExerciseRendererProps {
	/** Placeholder text for the textarea */
	readonly placeholder?: string;
}

/**
 * Props for scenario renderer
 */
export interface ScenarioRendererProps extends ExerciseRendererProps {
	/** Whether to show context collapsed initially */
	readonly collapsedContext?: boolean;
}

/**
 * Props for ranking renderer
 */
export interface RankingRendererProps extends ExerciseRendererProps {
	/** Custom instructions for drag and drop */
	readonly dragInstructions?: string;
}

/**
 * Props for matching renderer
 */
export interface MatchingRendererProps extends ExerciseRendererProps {
	/** Layout variant for the matching pairs */
	readonly layout?: "horizontal" | "vertical";
}

/**
 * Props for reflection renderer
 */
export interface ReflectionRendererProps extends ExerciseRendererProps {
	/** Whether to show word count guidance */
	readonly showWordCount?: boolean;
}

/**
 * Props for timed decision renderer
 */
export interface TimedDecisionRendererProps extends ExerciseRendererProps {
	/** Time remaining in seconds */
	readonly timeRemaining?: number;
	/** Callback when time is up */
	readonly onTimeUp?: () => void;
}

/**
 * Props for causal analysis / guided analysis renderer
 */
export interface CausalAnalysisRendererProps extends ExerciseRendererProps {
	/** Callback when a step is completed */
	readonly onStepComplete?: (stepIndex: number) => void;
}
