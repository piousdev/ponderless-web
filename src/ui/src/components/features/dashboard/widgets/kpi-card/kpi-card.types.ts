import type { LucideIcon } from "lucide-react";

/**
 * KPI Card props
 */
export interface KpiCardProps {
	/** Card title */
	readonly title: string;
	/** Main value to display */
	readonly value: string | number;
	/** Optional description or subtitle */
	readonly description?: string;
	/** Icon component to display */
	readonly icon?: LucideIcon;
	/** Trend direction and value */
	readonly trend?: {
		readonly direction: "up" | "down" | "neutral";
		readonly value: string;
		readonly label?: string;
	};
	/** Whether the card is in loading state */
	readonly loading?: boolean;
	/** Additional class names */
	readonly className?: string;
}
