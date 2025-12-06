import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Trend direction for metric changes
 */
export type TrendDirection = "up" | "down" | "neutral";

/**
 * Props for the AdminStatCard component
 */
export interface AdminStatCardProps {
	/** Stat label */
	readonly label: string;
	/** Main value to display */
	readonly value: string | number;
	/** Optional icon component */
	readonly icon?: LucideIcon;
	/** Trend direction */
	readonly trend?: TrendDirection;
	/** Trend value (e.g., "+12%", "-5") */
	readonly trendValue?: string;
	/** Comparison period (e.g., "vs last week") */
	readonly trendLabel?: string;
	/** Whether the card is in loading state */
	readonly isLoading?: boolean;
	/** Click handler */
	readonly onClick?: () => void;
	/** Link href (makes card clickable) */
	readonly href?: string;
	/** Additional content below the value */
	readonly footer?: ReactNode;
	/** Additional CSS class */
	readonly className?: string;
	/** Test ID for testing */
	readonly testId?: string;
}
