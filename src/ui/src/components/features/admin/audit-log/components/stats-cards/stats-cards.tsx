/**
 * Audit Log Stats Cards
 *
 * Displays statistics for audit log entries
 */

import { Activity, Clock, TrendingUp } from "lucide-react";
import { AdminStatCard } from "@/components/features/admin";
import { Skeleton } from "@/components/ui/skeleton";
import type { AuditLogStatsCardsProps } from "../../audit-log.types";

export function AuditLogStatsCards({ stats, isLoading }: AuditLogStatsCardsProps) {
	if (isLoading) {
		return (
			<div className="grid gap-4 md:grid-cols-3" data-testid="stats-loading">
				{[1, 2, 3].map((i) => (
					<Skeleton key={i} className="h-24 w-full" />
				))}
			</div>
		);
	}

	if (!stats) {
		return null;
	}

	return (
		<div className="grid gap-4 md:grid-cols-3" data-testid="audit-log-stats">
			<AdminStatCard
				label="Total Events"
				value={stats.total.toLocaleString()}
				icon={Activity}
				testId="stat-total"
			/>
			<AdminStatCard
				label="Last 24 Hours"
				value={stats.last24h.toLocaleString()}
				icon={Clock}
				testId="stat-24h"
			/>
			<AdminStatCard
				label="Last 7 Days"
				value={stats.last7d.toLocaleString()}
				icon={TrendingUp}
				testId="stat-7d"
			/>
		</div>
	);
}
