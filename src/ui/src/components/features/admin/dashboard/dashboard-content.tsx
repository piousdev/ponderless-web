import { AdminPageHeader } from "@/components/features/admin";
import { QueryProvider } from "@/lib/query";
import { DashboardStats, QuickActions, RecentActivity, SystemAlerts } from "./components";
import type { DashboardContentProps } from "./dashboard.types";

/**
 * AdminDashboardContent - Main dashboard page content
 *
 * Displays:
 * - Page header with title
 * - Stats cards (auto-refresh every 60s)
 * - Quick actions
 * - Recent activity feed
 * - System health alerts
 *
 * @example
 * ```tsx
 * <AdminDashboardContent user={user} />
 * ```
 */
export function AdminDashboardContent({ user }: DashboardContentProps) {
	const greeting = getGreeting();
	const displayName = user.name || user.email.split("@")[0];

	return (
		<QueryProvider>
			<div className="space-y-6">
				<AdminPageHeader
					title={`${greeting}, ${displayName}`}
					description="Welcome to your admin dashboard. Here's what's happening today."
					testId="dashboard-header"
				/>

				{/* Stats Grid */}
				<DashboardStats />

				{/* Quick Actions */}
				<QuickActions />

				{/* Activity and Alerts Grid */}
				<div className="grid gap-6 lg:grid-cols-2">
					<RecentActivity />
					<SystemAlerts />
				</div>
			</div>
		</QueryProvider>
	);
}

/**
 * Get time-appropriate greeting
 */
function getGreeting(): string {
	const hour = new Date().getHours();
	if (hour < 12) return "Good morning";
	if (hour < 17) return "Good afternoon";
	return "Good evening";
}
