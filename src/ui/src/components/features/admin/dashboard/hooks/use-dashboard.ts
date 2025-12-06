/**
 * Admin Dashboard Hooks
 *
 * React Query hooks for fetching dashboard data with auto-refresh.
 */

import { useQuery } from "@tanstack/react-query";
import type { DashboardActivity, DashboardAlerts, DashboardStats } from "../dashboard.types";
import { fetchDashboardActivity, fetchDashboardAlerts, fetchDashboardStats } from "../services";

/**
 * Query keys for dashboard data
 */
export const dashboardQueryKeys = {
	stats: ["admin", "dashboard", "stats"] as const,
	activity: (page: number) => ["admin", "dashboard", "activity", page] as const,
	alerts: ["admin", "dashboard", "alerts"] as const,
} as const;

/**
 * Default refresh interval (60 seconds)
 */
const REFRESH_INTERVAL = 60 * 1000;

/**
 * Hook options
 */
interface UseDashboardOptions {
	readonly enabled?: boolean;
	readonly refetchInterval?: number | false;
}

/**
 * Hook for fetching dashboard stats
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useDashboardStats();
 * ```
 */
export function useDashboardStats(options?: UseDashboardOptions) {
	return useQuery<DashboardStats>({
		queryKey: dashboardQueryKeys.stats,
		queryFn: fetchDashboardStats,
		staleTime: 30 * 1000, // 30 seconds
		gcTime: 5 * 60 * 1000, // 5 minutes
		refetchInterval: options?.refetchInterval ?? REFRESH_INTERVAL,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook for fetching recent activity
 *
 * @example
 * ```tsx
 * const { data, isLoading, fetchNextPage } = useDashboardActivity(1, 20);
 * ```
 */
export function useDashboardActivity(page = 1, limit = 20, options?: UseDashboardOptions) {
	return useQuery<DashboardActivity>({
		queryKey: dashboardQueryKeys.activity(page),
		queryFn: () => fetchDashboardActivity(page, limit),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		refetchInterval: options?.refetchInterval ?? REFRESH_INTERVAL,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook for fetching system alerts
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useDashboardAlerts();
 * ```
 */
export function useDashboardAlerts(options?: UseDashboardOptions) {
	return useQuery<DashboardAlerts>({
		queryKey: dashboardQueryKeys.alerts,
		queryFn: fetchDashboardAlerts,
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		refetchInterval: options?.refetchInterval ?? REFRESH_INTERVAL,
		enabled: options?.enabled ?? true,
	});
}
