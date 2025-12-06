/**
 * Exercise control component types
 */

/**
 * Submit button props
 */
export interface SubmitButtonProps {
	/** Handler for submit action */
	readonly onSubmit: () => void;
	/** Handler for skip action */
	readonly onSkip?: () => void;
	/** Whether submission is in progress */
	readonly isSubmitting?: boolean;
	/** Whether the submit button should be disabled */
	readonly disabled?: boolean;
	/** Whether this is the last exercise */
	readonly isLastExercise?: boolean;
	/** Custom submit button text */
	readonly submitText?: string;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Hint button props
 */
export interface HintButtonProps {
	/** Available hints */
	readonly hints: readonly string[];
	/** Number of hints already used */
	readonly hintsUsed: number;
	/** Handler for using a hint */
	readonly onUseHint: () => void;
	/** Whether hints are disabled */
	readonly disabled?: boolean;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Exercise timer props
 */
export interface ExerciseTimerProps {
	/** Time limit in seconds */
	readonly timeLimit: number;
	/** Time elapsed in seconds */
	readonly timeElapsed?: number;
	/** Whether the timer is paused */
	readonly isPaused?: boolean;
	/** Whether to show as countdown (true) or count up (false) */
	readonly countdown?: boolean;
	/** Handler when time runs out */
	readonly onTimeUp?: () => void;
	/** Handler for pause/resume */
	readonly onPauseToggle?: () => void;
	/** Whether to show pause controls */
	readonly showPauseControl?: boolean;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Exercise controls bar props (combines all controls)
 */
export interface ExerciseControlsBarProps {
	/** Handler for submit action */
	readonly onSubmit: () => void;
	/** Handler for skip action */
	readonly onSkip?: () => void;
	/** Whether submission is in progress */
	readonly isSubmitting?: boolean;
	/** Whether the submit button should be disabled */
	readonly submitDisabled?: boolean;
	/** Whether this is the last exercise */
	readonly isLastExercise?: boolean;
	/** Custom submit button text */
	readonly submitText?: string;
	/** Available hints */
	readonly hints?: readonly string[];
	/** Number of hints already used */
	readonly hintsUsed?: number;
	/** Handler for using a hint */
	readonly onUseHint?: () => void;
	/** Whether hints are disabled */
	readonly hintsDisabled?: boolean;
	/** Additional class names */
	readonly className?: string;
}
