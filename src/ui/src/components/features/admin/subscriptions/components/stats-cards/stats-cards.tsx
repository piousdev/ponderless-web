/**
 * Subscription Stats Cards
 *
 * Displays subscription statistics
 */

import { AlertTriangle, Calendar, CheckCircle, Clock, XCircle } from "lucide-react";
import { AdminStatCard } from "@/components/features/admin";
import { Skeleton } from "@/components/ui/skeleton";
import type { SubscriptionStatsCardsProps } from "../../subscriptions.types";

export function SubscriptionStatsCards({ stats, isLoading }: SubscriptionStatsCardsProps) {
	if (isLoading) {
		return (
			<div className="grid gap-4 md:grid-cols-5" data-testid="stats-loading">
				{[1, 2, 3, 4, 5].map((i) => (
					<Skeleton key={i} className="h-24 w-full" />
				))}
			</div>
		);
	}

	if (!stats) {
		return null;
	}

	return (
		<div className="grid gap-4 md:grid-cols-5" data-testid="subscription-stats">
			<AdminStatCard
				label="Active"
				value={stats.active.toLocaleString()}
				icon={CheckCircle}
				testId="stat-active"
			/>
			<AdminStatCard
				label="Trialing"
				value={stats.trialing.toLocaleString()}
				icon={Clock}
				testId="stat-trialing"
			/>
			<AdminStatCard
				label="Past Due"
				value={stats.pastDue.toLocaleString()}
				icon={AlertTriangle}
				testId="stat-past-due"
			/>
			<AdminStatCard
				label="Canceled (30d)"
				value={stats.canceledRecent.toLocaleString()}
				icon={XCircle}
				testId="stat-canceled"
			/>
			<AdminStatCard
				label="Expiring Soon"
				value={stats.expiringSoon.toLocaleString()}
				icon={Calendar}
				testId="stat-expiring"
			/>
		</div>
	);
}
