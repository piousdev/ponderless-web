import type { SessionProgress } from "../exercise.types";
import type { StepProgress } from "../page/page.types";

/**
 * Session progress bar component props
 */
export interface SessionProgressBarProps {
	/** Progress data */
	readonly progress: SessionProgress;
	/** Step progress for multi-step exercises (overrides session progress display) */
	readonly stepProgress?: StepProgress;
	/** Optional module name to display */
	readonly moduleName?: string;
	/** Show time remaining */
	readonly showTimer?: boolean;
	/** Time remaining in seconds */
	readonly timeRemaining?: number;
	/** Whether the session is paused */
	readonly isPaused?: boolean;
	/** Callback when pause/resume is toggled */
	readonly onPauseToggle?: () => void;
	/** Additional class names */
	readonly className?: string;
}
