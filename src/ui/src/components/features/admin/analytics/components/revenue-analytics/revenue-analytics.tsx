/**
 * RevenueAnalytics Component
 *
 * Displays revenue and subscription metrics
 */

import { CreditCard, Euro, TrendingDown, UserMinus } from "lucide-react";
import { AdminStatCard } from "@/components/features/admin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AnalyticsQueryParams } from "../../analytics.types";
import { useRevenueAnalytics } from "../../hooks";

export interface RevenueAnalyticsProps {
	readonly params?: AnalyticsQueryParams;
	readonly className?: string;
}

export function RevenueAnalytics({ params, className }: RevenueAnalyticsProps) {
	const { data, isLoading, error } = useRevenueAnalytics(params);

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
				<p className="text-sm text-destructive">Failed to load revenue analytics</p>
			</div>
		);
	}

	const { summary, breakdown } = data;

	// Format currency in Euros - Belgian format (handles null/undefined values)
	const formatCurrency = (amount: number | null | undefined) => {
		const safeAmount = amount ?? 0;
		return new Intl.NumberFormat("nl-BE", {
			style: "currency",
			currency: "EUR",
			minimumFractionDigits: 0,
			maximumFractionDigits: 0,
		}).format(safeAmount / 100); // Assuming amounts are in cents
	};

	return (
		<div className={cn("space-y-6", className)}>
			{/* Summary Stats */}
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<AdminStatCard
					label="Active Subscriptions"
					value={summary.activeSubscriptions}
					icon={CreditCard}
					footer={<span className="text-xs text-muted-foreground">Currently paying</span>}
					testId="analytics-active-subs"
				/>
				<AdminStatCard
					label="MRR"
					value={formatCurrency(summary.mrr)}
					icon={Euro}
					footer={<span className="text-xs text-muted-foreground">Monthly recurring</span>}
					trend={summary.mrr > 0 ? "up" : "neutral"}
					testId="analytics-mrr"
				/>
				<AdminStatCard
					label="Churn Rate"
					value={`${summary.churnRate}%`}
					icon={TrendingDown}
					footer={<span className="text-xs text-muted-foreground">In selected period</span>}
					trend={summary.churnRate > 5 ? "down" : summary.churnRate > 2 ? "neutral" : "up"}
					testId="analytics-churn-rate"
				/>
				<AdminStatCard
					label="Canceled"
					value={summary.canceledSubscriptions}
					icon={UserMinus}
					footer={<span className="text-xs text-muted-foreground">In selected period</span>}
					trend={summary.canceledSubscriptions > 0 ? "down" : "neutral"}
					testId="analytics-canceled"
				/>
			</div>

			{/* Charts Row */}
			<div className="grid gap-4 md:grid-cols-2">
				{/* Subscriptions by Status */}
				<Card>
					<CardHeader>
						<CardTitle>Subscription Status</CardTitle>
						<CardDescription>Distribution by subscription status</CardDescription>
					</CardHeader>
					<CardContent>
						{breakdown.byStatus.length > 0 ? (
							<div className="space-y-3">
								{breakdown.byStatus.map((status) => {
									const total = breakdown.byStatus.reduce((sum, s) => sum + s.count, 0);
									const percentage = total > 0 ? Math.round((status.count / total) * 100) : 0;
									const statusColors: Record<string, string> = {
										active: "bg-green-500",
										trialing: "bg-blue-500",
										past_due: "bg-yellow-500",
										canceled: "bg-red-500",
										unpaid: "bg-orange-500",
									};
									return (
										<div key={status.status} className="space-y-1">
											<div className="flex items-center justify-between text-sm">
												<span className="capitalize">{status.status.replace(/_/g, " ")}</span>
												<span className="text-muted-foreground">
													{status.count} ({percentage}%)
												</span>
											</div>
											<div className="h-2 bg-muted rounded-full overflow-hidden">
												<div
													className={cn(
														"h-full rounded-full transition-all",
														statusColors[status.status] || "bg-primary"
													)}
													style={{ width: `${percentage}%` }}
												/>
											</div>
										</div>
									);
								})}
							</div>
						) : (
							<p className="text-sm text-muted-foreground text-center py-8">
								No subscription data available
							</p>
						)}
					</CardContent>
				</Card>

				{/* Daily Revenue */}
				<Card>
					<CardHeader>
						<CardTitle>Daily Revenue</CardTitle>
						<CardDescription>Revenue over time</CardDescription>
					</CardHeader>
					<CardContent>
						{breakdown.dailyRevenue.length > 0 ? (
							<div className="space-y-2">
								{breakdown.dailyRevenue.slice(-7).map((day) => (
									<div key={day.date} className="flex items-center justify-between text-sm">
										<span className="text-muted-foreground">
											{new Date(day.date).toLocaleDateString("nl-BE", {
												day: "numeric",
												month: "short",
											})}
										</span>
										<div className="flex items-center gap-2">
											<span className="font-medium">{formatCurrency(day.amount)}</span>
											<span className="text-muted-foreground text-xs">
												({day.count} transactions)
											</span>
										</div>
									</div>
								))}
							</div>
						) : (
							<p className="text-sm text-muted-foreground text-center py-8">
								No revenue data for this period
							</p>
						)}
					</CardContent>
				</Card>
			</div>

			{/* Total Revenue Summary */}
			<Card>
				<CardHeader>
					<CardTitle>Revenue Summary</CardTitle>
					<CardDescription>Total revenue in selected period</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex items-center justify-between">
						<div>
							<p className="text-4xl font-bold">{formatCurrency(summary.totalRevenue)}</p>
							<p className="text-sm text-muted-foreground mt-1">
								{summary.newSubscriptions} new subscriptions in this period
							</p>
						</div>
						<div className="text-right">
							<p className="text-sm text-muted-foreground">Monthly Recurring Revenue</p>
							<p className="text-2xl font-semibold text-primary">{formatCurrency(summary.mrr)}</p>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
