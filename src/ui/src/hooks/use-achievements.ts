import { useQuery } from "@tanstack/react-query";
import type {
	AllAchievementsResponse,
	EarnedAchievementsResponse,
	InProgressAchievementsResponse,
} from "@/lib/api";
import { apiClient } from "@/lib/api";

/**
 * Query keys for achievements
 */
export const achievementsQueryKey = {
	all: ["achievements"] as const,
	earned: ["achievements", "earned"] as const,
	inProgress: ["achievements", "in-progress"] as const,
} as const;

/**
 * Options for achievement hooks
 */
export interface UseAchievementsOptions<T> {
	readonly initialData?: T;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch all achievements with user progress
 *
 * @example
 * ```tsx
 * const { data } = useAllAchievements();
 *
 * if (data) {
 *   return (
 *     <AchievementsGrid
 *       achievements={data.achievements}
 *       categories={data.categories}
 *     />
 *   );
 * }
 * ```
 */
export function useAllAchievements(options?: UseAchievementsOptions<AllAchievementsResponse>) {
	return useQuery({
		queryKey: achievementsQueryKey.all,
		queryFn: () => apiClient.get<AllAchievementsResponse>("/achievements"),
		staleTime: 5 * 60 * 1000, // 5 minutes
		gcTime: 15 * 60 * 1000, // 15 minutes
		initialData: options?.initialData,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook to fetch earned achievements
 *
 * @example
 * ```tsx
 * const { data } = useEarnedAchievements();
 *
 * if (data) {
 *   return <BadgeDisplay badges={data.achievements} total={data.total} />;
 * }
 * ```
 */
export function useEarnedAchievements(
	options?: UseAchievementsOptions<EarnedAchievementsResponse>
) {
	return useQuery({
		queryKey: achievementsQueryKey.earned,
		queryFn: () => apiClient.get<EarnedAchievementsResponse>("/achievements/earned"),
		staleTime: 2 * 60 * 1000, // 2 minutes
		gcTime: 10 * 60 * 1000, // 10 minutes
		initialData: options?.initialData,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook to fetch in-progress achievements
 *
 * @example
 * ```tsx
 * const { data } = useInProgressAchievements();
 *
 * if (data) {
 *   return (
 *     <AchievementProgressList achievements={data.achievements} />
 *   );
 * }
 * ```
 */
export function useInProgressAchievements(
	options?: UseAchievementsOptions<InProgressAchievementsResponse>
) {
	return useQuery({
		queryKey: achievementsQueryKey.inProgress,
		queryFn: () => apiClient.get<InProgressAchievementsResponse>("/achievements/in-progress"),
		staleTime: 2 * 60 * 1000, // 2 minutes
		gcTime: 10 * 60 * 1000, // 10 minutes
		initialData: options?.initialData,
		enabled: options?.enabled ?? true,
	});
}
