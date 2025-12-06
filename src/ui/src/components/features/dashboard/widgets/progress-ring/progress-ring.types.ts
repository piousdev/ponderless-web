/**
 * Progress Ring props
 */
export interface ProgressRingProps {
	/** Progress value (0-100) */
	readonly value: number;
	/** Ring size in pixels */
	readonly size?: number;
	/** Stroke width */
	readonly strokeWidth?: number;
	/** Primary color (progress) */
	readonly color?: string;
	/** Track color */
	readonly trackColor?: string;
	/** Label to display inside ring */
	readonly label?: string;
	/** Whether to show percentage inside */
	readonly showPercentage?: boolean;
	/** Additional class names */
	readonly className?: string;
}
