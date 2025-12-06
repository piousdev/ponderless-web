/**
 * Props for the TopProgressBar component
 */
export interface TopProgressBarProps {
	/** Progress value from 0 to 100 */
	readonly progress: number;
	/** Whether to show indeterminate loading animation */
	readonly indeterminate?: boolean;
	/** Whether the bar is visible */
	readonly visible?: boolean;
	/** Optional CSS class name */
	readonly className?: string;
}
