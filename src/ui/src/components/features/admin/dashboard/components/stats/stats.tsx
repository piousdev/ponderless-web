import { Activity, BookOpen, CheckCircle, Users } from "lucide-react";
import { AdminStatCard } from "@/components/features/admin";
import { useDashboardStats } from "../../hooks";

/**
 * DashboardStats - Displays 4 metric cards with key dashboard statistics
 *
 * Shows:
 * - Total users with trend
 * - Active users (last 7 days)
 * - Total exercises
 * - Completions with trend
 */
export function DashboardStats() {
	const { data: stats, isLoading, error } = useDashboardStats();

	if (error) {
		return (
			<div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
				Failed to load dashboard stats. Please try again.
			</div>
		);
	}

	const getTrendDirection = (trend: number | null | undefined): "up" | "down" | "neutral" => {
		if (trend === null || trend === undefined) return "neutral";
		if (trend > 0) return "up";
		if (trend < 0) return "down";
		return "neutral";
	};

	const formatTrendValue = (trend: number | null | undefined): string => {
		if (trend === null || trend === undefined) return "0%";
		const sign = trend > 0 ? "+" : "";
		return `${sign}${trend}%`;
	};

	return (
		<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
			<AdminStatCard
				label="Total Users"
				value={isLoading ? "-" : (stats?.users.total.toLocaleString() ?? "0")}
				icon={Users}
				trend={stats ? getTrendDirection(stats.users.trend) : undefined}
				trendValue={stats ? formatTrendValue(stats.users.trend) : undefined}
				trendLabel="vs last 30 days"
				isLoading={isLoading}
				href="/admin/users"
				testId="stat-total-users"
			/>

			<AdminStatCard
				label="Active Users"
				value={isLoading ? "-" : (stats?.activeUsers.last7Days.toLocaleString() ?? "0")}
				icon={Activity}
				trend={stats ? getTrendDirection(stats.activeUsers.trend) : undefined}
				trendValue={stats ? formatTrendValue(stats.activeUsers.trend) : undefined}
				trendLabel="vs previous week"
				isLoading={isLoading}
				testId="stat-active-users"
			/>

			<AdminStatCard
				label="Exercises"
				value={isLoading ? "-" : (stats?.exercises.total.toLocaleString() ?? "0")}
				icon={BookOpen}
				footer={
					stats ? (
						<span className="text-sm text-muted-foreground">
							{stats.exercises.published} published
						</span>
					) : undefined
				}
				isLoading={isLoading}
				href="/admin/exercises"
				testId="stat-exercises"
			/>

			<AdminStatCard
				label="Completions"
				value={isLoading ? "-" : (stats?.completions.total.toLocaleString() ?? "0")}
				icon={CheckCircle}
				trend={stats ? getTrendDirection(stats.completions.trend) : undefined}
				trendValue={stats ? formatTrendValue(stats.completions.trend) : undefined}
				trendLabel="vs last 30 days"
				isLoading={isLoading}
				testId="stat-completions"
			/>
		</div>
	);
}
