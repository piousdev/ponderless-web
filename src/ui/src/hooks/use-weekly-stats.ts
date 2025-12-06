import { useQuery } from "@tanstack/react-query";
import type { WeeklyStatsResponse } from "@/lib/api";
import { apiClient } from "@/lib/api";

/**
 * Query key factory for weekly stats
 */
export const weeklyStatsQueryKey = (weekOffset = 0) => ["stats", "weekly", { weekOffset }] as const;

/**
 * Options for the useWeeklyStats hook
 */
export interface UseWeeklyStatsOptions {
	readonly weekOffset?: number;
	readonly initialData?: WeeklyStatsResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch weekly stats for charts
 *
 * Provides daily activity data for the specified week:
 * - Exercises completed per day
 * - Time spent per day
 * - Score trends
 *
 * @param options.weekOffset - Number of weeks back (0 = current week)
 *
 * @example
 * ```tsx
 * const { data } = useWeeklyStats({ weekOffset: 0 });
 *
 * if (data) {
 *   return <ActivityChart data={data.dailyStats} />;
 * }
 * ```
 */
export function useWeeklyStats(options?: UseWeeklyStatsOptions) {
	const { weekOffset = 0, initialData, enabled } = options ?? {};

	return useQuery({
		queryKey: weeklyStatsQueryKey(weekOffset),
		queryFn: () =>
			apiClient.get<WeeklyStatsResponse>("/stats/weekly", {
				params: weekOffset !== 0 ? { weekOffset } : undefined,
			}),
		staleTime: 5 * 60 * 1000, // 5 minutes
		gcTime: 15 * 60 * 1000, // 15 minutes
		initialData,
		enabled: enabled ?? true,
	});
}
