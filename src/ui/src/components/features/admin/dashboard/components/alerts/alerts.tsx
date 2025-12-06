import { AlertCircle, AlertTriangle, CheckCircle, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AlertItem, AlertLevel, SystemHealthStatus } from "../../dashboard.types";
import { useDashboardAlerts } from "../../hooks";

/**
 * Get icon for alert level
 */
function getAlertIcon(level: AlertLevel) {
	switch (level) {
		case "error":
			return AlertCircle;
		case "warning":
			return AlertTriangle;
		case "info":
			return Info;
		default:
			return Info;
	}
}

/**
 * Get color classes for alert level
 */
function getAlertColor(level: AlertLevel): string {
	switch (level) {
		case "error":
			return "text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/30";
		case "warning":
			return "text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/30";
		case "info":
			return "text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/30";
		default:
			return "text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-900/30";
	}
}

/**
 * Get health status indicator
 */
function getHealthStatusConfig(status: SystemHealthStatus) {
	switch (status) {
		case "healthy":
			return {
				icon: CheckCircle,
				label: "All systems operational",
				color: "text-green-600 dark:text-green-400",
				bgColor: "bg-green-100 dark:bg-green-900/30",
			};
		case "warning":
			return {
				icon: AlertTriangle,
				label: "Some issues detected",
				color: "text-yellow-600 dark:text-yellow-400",
				bgColor: "bg-yellow-100 dark:bg-yellow-900/30",
			};
		case "degraded":
			return {
				icon: AlertCircle,
				label: "System degraded",
				color: "text-red-600 dark:text-red-400",
				bgColor: "bg-red-100 dark:bg-red-900/30",
			};
		default:
			return {
				icon: Info,
				label: "Unknown status",
				color: "text-gray-600 dark:text-gray-400",
				bgColor: "bg-gray-100 dark:bg-gray-900/30",
			};
	}
}

/**
 * Alert item row component
 */
function AlertRow({ alert }: { readonly alert: AlertItem }) {
	const Icon = getAlertIcon(alert.level);
	const colorClass = getAlertColor(alert.level);

	return (
		<div className="flex items-start gap-3 py-3 border-b last:border-b-0">
			<div className={cn("rounded-full p-2", colorClass)}>
				<Icon className="h-4 w-4" />
			</div>
			<div className="flex-1 min-w-0">
				<p className="text-sm font-medium">{alert.title}</p>
				<p className="text-sm text-muted-foreground">{alert.message}</p>
			</div>
		</div>
	);
}

/**
 * System health banner
 */
function HealthBanner({ status }: { readonly status: SystemHealthStatus }) {
	const config = getHealthStatusConfig(status);
	const Icon = config.icon;

	return (
		<div className={cn("flex items-center gap-2 rounded-lg p-3 mb-4", config.bgColor)}>
			<Icon className={cn("h-5 w-5", config.color)} />
			<span className={cn("text-sm font-medium", config.color)}>{config.label}</span>
		</div>
	);
}

/**
 * Loading skeleton for alerts
 */
function AlertsSkeleton() {
	return (
		<div className="space-y-3">
			<Skeleton className="h-12 w-full rounded-lg" />
			{Array.from({ length: 3 }).map((_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: Skeleton rows are static
				<div key={`alert-skeleton-${i}`} className="flex items-start gap-3 py-3">
					<Skeleton className="h-8 w-8 rounded-full" />
					<div className="flex-1 space-y-2">
						<Skeleton className="h-4 w-32" />
						<Skeleton className="h-3 w-full" />
					</div>
				</div>
			))}
		</div>
	);
}

/**
 * SystemAlerts - Displays system health indicators and alerts
 *
 * Shows:
 * - Overall system health status banner
 * - List of alerts sorted by severity
 */
export function SystemAlerts() {
	const { data, isLoading, error } = useDashboardAlerts();

	if (error) {
		return (
			<Card>
				<CardHeader>
					<CardTitle>System Health</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="text-sm text-destructive">
						Failed to load system health. Please try again.
					</div>
				</CardContent>
			</Card>
		);
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>System Health</CardTitle>
			</CardHeader>
			<CardContent>
				{isLoading ? (
					<AlertsSkeleton />
				) : (
					<>
						{data?.systemHealth && <HealthBanner status={data.systemHealth.status} />}
						{data?.alerts.length === 0 ? (
							<p className="text-sm text-muted-foreground text-center py-4">
								No alerts to display.
							</p>
						) : (
							<div className="divide-y">
								{data?.alerts.map((alert) => (
									<AlertRow key={alert.id} alert={alert} />
								))}
							</div>
						)}
					</>
				)}
			</CardContent>
		</Card>
	);
}
