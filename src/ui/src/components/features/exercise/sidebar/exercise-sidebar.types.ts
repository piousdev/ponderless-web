import type { ExerciseSession, GlossaryTerm, SessionExercise } from "../exercise.types";

// Re-export GlossaryTerm for sidebar usage
export type { GlossaryTerm };

/**
 * Exercise sidebar props
 */
export interface ExerciseSidebarProps {
	/** The current exercise */
	readonly exercise: SessionExercise;
	/** The session data */
	readonly session: ExerciseSession;
	/** Current exercise index (0-based) */
	readonly currentIndex: number;
	/** Total exercises in session */
	readonly totalExercises: number;
	/** Time elapsed in seconds */
	readonly elapsedSeconds?: number;
	/** Whether sidebar is open (mobile) */
	readonly isOpen?: boolean;
	/** Callback to toggle sidebar (mobile) */
	readonly onToggle?: () => void;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Sidebar content props (shared between desktop and mobile)
 */
export interface SidebarContentProps {
	/** The current exercise */
	readonly exercise: SessionExercise;
	/** The session data */
	readonly session: ExerciseSession;
	/** Current exercise index (0-based) */
	readonly currentIndex: number;
	/** Total exercises in session */
	readonly totalExercises: number;
	/** Time elapsed in seconds */
	readonly elapsedSeconds?: number;
}

/**
 * Info card props
 */
export interface InfoCardProps {
	/** Card title */
	readonly title: string;
	/** Card icon */
	readonly icon: React.ReactNode;
	/** Card content */
	readonly children: React.ReactNode;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Exercise type display info
 */
export interface ExerciseTypeInfo {
	readonly label: string;
	readonly description: string;
}

/**
 * Success criteria for conjecture exercises
 */
export interface SuccessCriteria {
	readonly name: string;
	readonly description: string;
}
