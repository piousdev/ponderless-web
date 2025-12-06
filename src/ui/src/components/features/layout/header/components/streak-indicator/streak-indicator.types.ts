import type { StreakResponse } from "@/lib/api";

/**
 * StreakIndicator component props
 */
export interface StreakIndicatorProps {
	/** Initial streak response for SSR hydration */
	readonly initialData?: StreakResponse;
	/** Compact mode shows only the flame icon with count */
	readonly compact?: boolean;
}
