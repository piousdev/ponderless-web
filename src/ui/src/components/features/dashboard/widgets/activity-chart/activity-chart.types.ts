import type { DailyStatPoint } from "@/lib/api";

/**
 * Activity Chart props
 */
export interface ActivityChartProps {
	/** Daily stats data points */
	readonly data?: readonly DailyStatPoint[];
	/** Whether the chart is loading */
	readonly loading?: boolean;
	/** Chart title */
	readonly title?: string;
	/** Additional class names */
	readonly className?: string;
}
