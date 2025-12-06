import type { ModuleProgressData } from "@/lib/api";

/**
 * Module Progress Card props
 */
export interface ModuleProgressCardProps {
	/** Module progress data */
	readonly progress: ModuleProgressData;
	/** Whether to show compact view */
	readonly compact?: boolean;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Module Progress List props
 */
export interface ModuleProgressListProps {
	/** Array of module progress data */
	readonly modules?: readonly ModuleProgressData[];
	/** Whether the list is loading */
	readonly loading?: boolean;
	/** Maximum items to display */
	readonly maxItems?: number;
	/** Additional class names */
	readonly className?: string;
}
