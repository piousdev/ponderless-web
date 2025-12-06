/**
 * UserAnalytics Component
 *
 * Displays user growth metrics and charts
 */

import { Activity, TrendingUp, UserCheck, Users } from "lucide-react";
import { AdminStatCard } from "@/components/features/admin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AnalyticsQueryParams } from "../../analytics.types";
import { useUserAnalytics } from "../../hooks";

export interface UserAnalyticsProps {
	readonly params?: AnalyticsQueryParams;
	readonly className?: string;
}

export function UserAnalytics({ params, className }: UserAnalyticsProps) {
	const { data, isLoading, error } = useUserAnalytics(params);

	if (isLoading) {
		return (
			<div className={cn("space-y-6", className)}>
				<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
					<Skeleton className="h-32 rounded-lg" />
					<Skeleton className="h-32 rounded-lg" />
					<Skeleton className="h-32 rounded-lg" />
					<Skeleton className="h-32 rounded-lg" />
				</div>
				<div className="grid gap-4 md:grid-cols-2">
					<Skeleton className="h-64 rounded-lg" />
					<Skeleton className="h-64 rounded-lg" />
				</div>
			</div>
		);
	}

	if (error || !data) {
		return (
			<div
				className={cn("rounded-lg border border-destructive/50 bg-destructive/10 p-4", className)}
			>
				<p className="text-sm text-destructive">Failed to load user analytics</p>
			</div>
		);
	}

	const { summary, breakdown } = data;

	return (
		<div className={cn("space-y-6", className)}>
			{/* Summary Stats */}
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<AdminStatCard
					label="Total Users"
					value={summary.totalUsers}
					icon={Users}
					footer={<span className="text-xs text-muted-foreground">All registered users</span>}
					testId="analytics-total-users"
				/>
				<AdminStatCard
					label="New Users"
					value={summary.newUsers}
					icon={TrendingUp}
					footer={<span className="text-xs text-muted-foreground">In selected period</span>}
					trend={summary.newUsers > 0 ? "up" : "neutral"}
					testId="analytics-new-users"
				/>
				<AdminStatCard
					label="Active Users"
					value={summary.activeUsers}
					icon={Activity}
					footer={<span className="text-xs text-muted-foreground">Completed exercises</span>}
					testId="analytics-active-users"
				/>
				<AdminStatCard
					label="Verified Users"
					value={summary.verifiedUsers}
					icon={UserCheck}
					footer={
						<span className="text-xs text-muted-foreground">
							{summary.totalUsers > 0
								? `${Math.round((summary.verifiedUsers / summary.totalUsers) * 100)}%`
								: "0%"}{" "}
							verification rate
						</span>
					}
					testId="analytics-verified-users"
				/>
			</div>

			{/* Charts Row */}
			<div className="grid gap-4 md:grid-cols-2">
				{/* Daily Signups Chart */}
				<Card>
					<CardHeader>
						<CardTitle>Daily Signups</CardTitle>
						<CardDescription>New user registrations over time</CardDescription>
					</CardHeader>
					<CardContent>
						{breakdown.dailySignups.length > 0 ? (
							<div className="space-y-2">
								{breakdown.dailySignups.slice(-7).map((day) => (
									<div key={day.date} className="flex items-center justify-between text-sm">
										<span className="text-muted-foreground">
											{new Date(day.date).toLocaleDateString("nl-BE", {
												day: "numeric",
												month: "short",
											})}
										</span>
										<div className="flex items-center gap-2">
											<div
												className="h-2 bg-primary rounded"
												style={{ width: `${Math.min(day.count * 10, 100)}px` }}
											/>
											<span className="font-medium w-8 text-right">{day.count}</span>
										</div>
									</div>
								))}
							</div>
						) : (
							<p className="text-sm text-muted-foreground text-center py-8">
								No signup data for this period
							</p>
						)}
					</CardContent>
				</Card>

				{/* Users by Role */}
				<Card>
					<CardHeader>
						<CardTitle>Users by Role</CardTitle>
						<CardDescription>Distribution of user roles</CardDescription>
					</CardHeader>
					<CardContent>
						{breakdown.byRole.length > 0 ? (
							<div className="space-y-3">
								{breakdown.byRole.map((role) => {
									const percentage =
										summary.totalUsers > 0
											? Math.round((role.count / summary.totalUsers) * 100)
											: 0;
									return (
										<div key={role.role} className="space-y-1">
											<div className="flex items-center justify-between text-sm">
												<span className="capitalize">{role.role.replace(/_/g, " ")}</span>
												<span className="text-muted-foreground">
													{role.count} ({percentage}%)
												</span>
											</div>
											<div className="h-2 bg-muted rounded-full overflow-hidden">
												<div
													className="h-full bg-primary rounded-full transition-all"
													style={{ width: `${percentage}%` }}
												/>
											</div>
										</div>
									);
								})}
							</div>
						) : (
							<p className="text-sm text-muted-foreground text-center py-8">
								No role data available
							</p>
						)}
					</CardContent>
				</Card>
			</div>

			{/* Retention Rate */}
			<Card>
				<CardHeader>
					<CardTitle>7-Day Retention Rate</CardTitle>
					<CardDescription>
						Percentage of users who signed up 7+ days ago and were active in the last 7 days
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex items-center gap-4">
						<div className="text-4xl font-bold">{summary.retentionRate7Day}%</div>
						<div className="flex-1">
							<div className="h-4 bg-muted rounded-full overflow-hidden">
								<div
									className={cn(
										"h-full rounded-full transition-all",
										summary.retentionRate7Day >= 50 ? "bg-green-500" : "bg-yellow-500"
									)}
									style={{ width: `${summary.retentionRate7Day}%` }}
								/>
							</div>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
