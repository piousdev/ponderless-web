import { useQuery } from "@tanstack/react-query";
import type { DailyResponse } from "@/lib/api";
import { apiClient } from "@/lib/api";

/**
 * Query key for daily assignment data
 */
export const dailyAssignmentQueryKey = ["daily", "assignment"] as const;

/**
 * Options for the useDailyAssignment hook
 */
export interface UseDailyAssignmentOptions {
	readonly initialData?: DailyResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch today's daily assignment
 *
 * @example
 * ```tsx
 * const { data, isLoading, error } = useDailyAssignment();
 *
 * if (isLoading) return <Skeleton />;
 * if (data?.assignment) {
 *   return <DailyAssignmentCard assignment={data.assignment} />;
 * }
 * ```
 */
export function useDailyAssignment(options?: UseDailyAssignmentOptions) {
	return useQuery({
		queryKey: dailyAssignmentQueryKey,
		queryFn: () => apiClient.get<DailyResponse>("/daily"),
		staleTime: 5 * 60 * 1000, // 5 minutes
		gcTime: 10 * 60 * 1000, // 10 minutes
		initialData: options?.initialData,
		enabled: options?.enabled ?? true,
	});
}
