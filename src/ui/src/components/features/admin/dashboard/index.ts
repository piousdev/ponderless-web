// Main dashboard component

export { RecentActivity } from "./components/activity";
export { SystemAlerts } from "./components/alerts";
export { QuickActions } from "./components/quick-actions";

// Sub-components (for advanced usage)
export { DashboardStats as DashboardStatsComponent } from "./components/stats";
// Types
export type {
	ActivityItem,
	AlertItem,
	AlertLevel,
	DashboardActivity,
	DashboardAlerts,
	DashboardContentProps,
	DashboardStats,
	SystemHealthStatus,
} from "./dashboard.types";
export { AdminDashboardContent } from "./dashboard-content";
// Hooks
export {
	dashboardQueryKeys,
	useDashboardActivity,
	useDashboardAlerts,
	useDashboardStats,
} from "./hooks";
