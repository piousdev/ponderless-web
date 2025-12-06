import { useQuery } from "@tanstack/react-query";
import type { MonthlyStatsResponse } from "@/lib/api";
import { apiClient } from "@/lib/api";

/**
 * Query key factory for monthly stats
 */
export const monthlyStatsQueryKey = (monthOffset = 0) =>
	["stats", "monthly", { monthOffset }] as const;

/**
 * Options for the useMonthlyStats hook
 */
export interface UseMonthlyStatsOptions {
	readonly monthOffset?: number;
	readonly initialData?: MonthlyStatsResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch monthly stats for trend analysis
 *
 * Provides:
 * - Weekly summaries within the month
 * - Monthly trends and comparisons
 * - Long-term progress data
 *
 * @param options.monthOffset - Number of months back (0 = current month)
 *
 * @example
 * ```tsx
 * const { data } = useMonthlyStats({ monthOffset: 0 });
 *
 * if (data) {
 *   return <MonthlyTrendChart weeks={data.weeklySummaries} />;
 * }
 * ```
 */
export function useMonthlyStats(options?: UseMonthlyStatsOptions) {
	const { monthOffset = 0, initialData, enabled } = options ?? {};

	return useQuery({
		queryKey: monthlyStatsQueryKey(monthOffset),
		queryFn: () =>
			apiClient.get<MonthlyStatsResponse>("/stats/monthly", {
				params: monthOffset !== 0 ? { monthOffset } : undefined,
			}),
		staleTime: 10 * 60 * 1000, // 10 minutes
		gcTime: 30 * 60 * 1000, // 30 minutes
		initialData,
		enabled: enabled ?? true,
	});
}
