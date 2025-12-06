import type { User } from "better-auth";

/**
 * Dashboard Content props
 */
export interface DashboardContentProps {
	/** Current authenticated user */
	readonly user: User;
}
