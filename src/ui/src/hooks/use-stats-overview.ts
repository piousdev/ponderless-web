import { useQuery } from "@tanstack/react-query";
import type { StatsOverviewResponse } from "@/lib/api";
import { apiClient } from "@/lib/api";

/**
 * Query key for stats overview data
 */
export const statsOverviewQueryKey = ["stats", "overview"] as const;

/**
 * Options for the useStatsOverview hook
 */
export interface UseStatsOverviewOptions {
	readonly initialData?: StatsOverviewResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch stats overview (KPIs)
 *
 * Provides:
 * - Total exercises completed
 * - Average accuracy percentage
 * - Total time invested
 * - Current streak
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useStatsOverview();
 *
 * if (data) {
 *   return (
 *     <KPIGrid>
 *       <KPICard label="Exercises" value={data.stats.journey.exercisesCompleted} />
 *       <KPICard label="Accuracy" value={data.stats.exercises.averageScore} />
 *     </KPIGrid>
 *   );
 * }
 * ```
 */
export function useStatsOverview(options?: UseStatsOverviewOptions) {
	return useQuery({
		queryKey: statsOverviewQueryKey,
		queryFn: () => apiClient.get<StatsOverviewResponse>("/stats/overview"),
		staleTime: 2 * 60 * 1000, // 2 minutes
		gcTime: 10 * 60 * 1000, // 10 minutes
		initialData: options?.initialData,
		enabled: options?.enabled ?? true,
	});
}
