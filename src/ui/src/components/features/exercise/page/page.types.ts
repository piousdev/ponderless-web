import type { ExerciseSession, SessionEntryPoint, SessionExercise } from "../exercise.types";

/**
 * Exercise page types
 */

/**
 * Exercise session page props
 */
export interface ExerciseSessionPageProps {
	/** Session ID (if resuming) */
	readonly sessionId?: string;
	/** Exercise IDs to start a new session */
	readonly exerciseIds?: readonly string[];
	/** Entry point for new session */
	readonly entryPoint?: SessionEntryPoint;
	/** Module ID for new session */
	readonly moduleId?: string;
	/** Daily assignment ID (if applicable) */
	readonly dailyAssignmentId?: string;
	/** Callback when session completes */
	readonly onComplete?: () => void;
	/** Callback when session is abandoned */
	readonly onAbandon?: () => void;
	/** Callback to navigate to dashboard */
	readonly onDashboard?: () => void;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Exercise view props (single exercise display)
 */
export interface ExerciseViewProps {
	/** The current exercise */
	readonly exercise: SessionExercise;
	/** Whether this is the last exercise */
	readonly isLastExercise: boolean;
	/** Handler for submitting answer */
	readonly onSubmit: () => void;
	/** Handler for skipping */
	readonly onSkip: () => void;
	/** Handler for using hint */
	readonly onUseHint: () => void;
	/** Number of hints already used */
	readonly hintsUsed: number;
	/** Whether submission is in progress */
	readonly isSubmitting?: boolean;
	/** Whether submit is disabled */
	readonly submitDisabled?: boolean;
	/** Callback for step progress changes in multi-step exercises */
	readonly onStepProgressChange?: (progress: StepProgress | undefined) => void;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Step progress for multi-step exercises
 */
export interface StepProgress {
	/** Current step (1-based) */
	readonly current: number;
	/** Total steps */
	readonly total: number;
}

/**
 * Session header props
 */
export interface SessionHeaderProps {
	/** The current session */
	readonly session: ExerciseSession;
	/** Current exercise index (0-based) */
	readonly currentIndex: number;
	/** Step progress for multi-step exercises */
	readonly stepProgress?: StepProgress;
	/** Whether timer is paused */
	readonly isPaused?: boolean;
	/** Handler for pause/resume */
	readonly onPauseToggle?: () => void;
	/** Handler for abandoning session */
	readonly onAbandon?: () => void;
	/** Additional class names */
	readonly className?: string;
}
