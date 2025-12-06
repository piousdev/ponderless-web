import type { DailyAssignment } from "@/lib/api";

/**
 * Daily Assignment Card props
 */
export interface DailyAssignmentCardProps {
	/** The daily assignments data */
	readonly assignments?: readonly DailyAssignment[];
	/** The assigned date */
	readonly date?: string;
	/** Whether the card is loading */
	readonly loading?: boolean;
	/** Additional class names */
	readonly className?: string;
}
