import { useQuery } from "@tanstack/react-query";
import type { StreakResponse } from "@/lib/api";
import { apiClient } from "@/lib/api";

/**
 * Query key for streak data
 */
export const streakQueryKey = ["streak"] as const;

/**
 * Options for the useStreak hook
 */
export interface UseStreakOptions {
	readonly initialData?: StreakResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch current streak data
 *
 * @example
 * ```tsx
 * const { data, isLoading, error } = useStreak();
 *
 * if (isLoading) return <Skeleton />;
 * if (data) return <StreakDisplay days={data.streak.currentStreak} />;
 * ```
 */
export function useStreak(options?: UseStreakOptions) {
	return useQuery({
		queryKey: streakQueryKey,
		queryFn: () => apiClient.get<StreakResponse>("/daily/streak"),
		staleTime: 60 * 1000, // 1 minute
		gcTime: 5 * 60 * 1000, // 5 minutes
		initialData: options?.initialData,
		enabled: options?.enabled ?? true,
	});
}
