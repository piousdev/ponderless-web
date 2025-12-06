import type { ModuleProgressData } from "@/lib/api";

/**
 * Skill Radar chart props
 */
export interface SkillRadarProps {
	/** Module progress data for each skill */
	readonly data?: readonly ModuleProgressData[];
	/** Whether the chart is loading */
	readonly loading?: boolean;
	/** Chart title */
	readonly title?: string;
	/** Additional class names */
	readonly className?: string;
}

/**
 * Transformed data point for radar chart
 */
export interface SkillDataPoint {
	readonly skill: string;
	readonly shortName: string;
	readonly level: number;
	readonly maxLevel: number;
	readonly progress: number;
}
