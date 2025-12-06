import type { ExerciseSession, SessionExercise } from "../exercise.types";

/**
 * Review screen types
 */

/**
 * Session summary card props
 */
export interface SessionSummaryProps {
	/** The completed session */
	readonly session: ExerciseSession;
	/** Exercises in this session (for determining terminology) */
	readonly exercises?: readonly SessionExercise[];
	/** Additional class names */
	readonly className?: string;
}

/**
 * Exercise review item props
 */
export interface ExerciseReviewItemProps {
	/** The exercise with attempt data */
	readonly exercise: SessionExercise;
	/** Index of the exercise (1-based) */
	readonly index: number;
	/** Whether the item is expanded */
	readonly isExpanded?: boolean;
	/** Handler for toggling expansion */
	readonly onToggle?: () => void;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Review list props
 */
export interface ReviewListProps {
	/** Exercises with attempt data */
	readonly exercises: readonly SessionExercise[];
	/** Additional class names */
	readonly className?: string;
}

/**
 * Session results props
 */
export interface SessionResultsProps {
	/** The completed session */
	readonly session: ExerciseSession;
	/** Exercises with attempt data */
	readonly exercises: readonly SessionExercise[];
	/** Handler for continue action */
	readonly onContinue?: () => void;
	/** Handler for retry action */
	readonly onRetry?: () => void;
	/** Handler for reviewing a specific exercise */
	readonly onReviewExercise?: (exerciseId: string) => void;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Score display props
 */
export interface ScoreDisplayProps {
	/** Points earned */
	readonly pointsEarned: number;
	/** Maximum possible points */
	readonly maxPoints: number;
	/** Score percentage (0-100) */
	readonly percentage?: number;
	/** Size variant */
	readonly size?: "sm" | "md" | "lg";
	/** Additional class names */
	readonly className?: string;
}

/**
 * Stat card props
 */
export interface StatCardProps {
	/** Stat label */
	readonly label: string;
	/** Stat value */
	readonly value: string | number;
	/** Optional icon */
	readonly icon?: React.ReactNode;
	/** Optional description */
	readonly description?: string;
	/** Additional class names */
	readonly className?: string;
}
