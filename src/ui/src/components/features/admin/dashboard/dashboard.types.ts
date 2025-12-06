/**
 * Admin Dashboard Types
 *
 * Type definitions for dashboard API responses and component props.
 */

/**
 * Dashboard stats from /admin/dashboard/stats
 */
export interface DashboardStats {
	readonly users: Readonly<{
		total: number;
		newLast30Days: number;
		trend: number;
	}>;
	readonly activeUsers: Readonly<{
		last7Days: number;
		trend: number;
	}>;
	readonly exercises: Readonly<{
		total: number;
		published: number;
	}>;
	readonly completions: Readonly<{
		total: number;
		last30Days: number;
		trend: number;
	}>;
	readonly subscriptions: Readonly<{
		active: number;
	}>;
	readonly meta: Readonly<{
		generatedAt: string;
	}>;
}

/**
 * Activity item from /admin/dashboard/activity
 */
export interface ActivityItem {
	readonly type: "user_signup" | "exercise_completion" | "exercise_feedback" | "app_feedback";
	readonly id: string;
	readonly timestamp: string;
	readonly details: Readonly<Record<string, unknown>>;
}

/**
 * Dashboard activity response
 */
export interface DashboardActivity {
	readonly activities: readonly ActivityItem[];
	readonly pagination: Readonly<{
		page: number;
		limit: number;
		hasMore: boolean;
	}>;
	readonly meta: Readonly<{
		generatedAt: string;
	}>;
}

/**
 * Alert level for system health
 */
export type AlertLevel = "info" | "warning" | "error";

/**
 * System alert item
 */
export interface AlertItem {
	readonly id: string;
	readonly level: AlertLevel;
	readonly title: string;
	readonly message: string;
	readonly timestamp: string;
}

/**
 * System health status
 */
export type SystemHealthStatus = "healthy" | "warning" | "degraded";

/**
 * Dashboard alerts response
 */
export interface DashboardAlerts {
	readonly systemHealth: Readonly<{
		status: SystemHealthStatus;
		errorCount: number;
		warningCount: number;
		infoCount: number;
	}>;
	readonly alerts: readonly AlertItem[];
	readonly meta: Readonly<{
		generatedAt: string;
	}>;
}

/**
 * Props for the DashboardContent component
 */
export interface DashboardContentProps {
	readonly user: Readonly<{
		id: string;
		name?: string | null;
		email: string;
		role: string;
	}>;
}
