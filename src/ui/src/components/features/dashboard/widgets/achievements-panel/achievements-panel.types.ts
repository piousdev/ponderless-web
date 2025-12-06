import type { UserAchievement } from "@/lib/api";

/**
 * Achievements Panel props
 */
export interface AchievementsPanelProps {
	/** Recent earned achievements */
	readonly earned?: readonly UserAchievement[];
	/** In-progress achievements to show */
	readonly inProgress?: readonly UserAchievement[];
	/** Total achievements count */
	readonly totalEarned?: number;
	/** Whether the panel is loading */
	readonly loading?: boolean;
	/** Maximum items to display */
	readonly maxItems?: number;
	/** Additional class names */
	readonly className?: string;
}
