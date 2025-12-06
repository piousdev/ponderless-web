import { useQuery } from "@tanstack/react-query";
import type { ModulesProgressResponse, SingleModuleProgressResponse } from "@/lib/api";
import { apiClient } from "@/lib/api";

/**
 * Query key for all modules progress
 */
export const modulesProgressQueryKey = ["modules", "progress"] as const;

/**
 * Query key factory for single module progress
 */
export const moduleProgressQueryKey = (slug: string) => ["modules", "progress", slug] as const;

/**
 * Options for the useModulesProgress hook
 */
export interface UseModulesProgressOptions {
	readonly initialData?: ModulesProgressResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch progress across all modules
 *
 * Provides:
 * - Progress data for each of the 6 skill modules
 * - Summary statistics (started, completed, overall progress)
 * - Milestone achievements per module
 *
 * @example
 * ```tsx
 * const { data } = useModulesProgress();
 *
 * if (data) {
 *   return (
 *     <SkillRadarChart
 *       modules={data.progress}
 *       summary={data.summary}
 *     />
 *   );
 * }
 * ```
 */
export function useModulesProgress(options?: UseModulesProgressOptions) {
	return useQuery({
		queryKey: modulesProgressQueryKey,
		queryFn: () => apiClient.get<ModulesProgressResponse>("/modules/progress"),
		staleTime: 2 * 60 * 1000, // 2 minutes
		gcTime: 10 * 60 * 1000, // 10 minutes
		initialData: options?.initialData,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Options for the useModuleProgress hook
 */
export interface UseModuleProgressOptions {
	readonly slug: string;
	readonly initialData?: SingleModuleProgressResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch progress for a single module
 *
 * @param options.slug - Module slug (e.g., "hypothesis-generation")
 *
 * @example
 * ```tsx
 * const { data } = useModuleProgress({ slug: "bias-recognition" });
 *
 * if (data) {
 *   return (
 *     <ModuleProgressCard
 *       module={data.progress.module}
 *       level={data.progress.currentLevel}
 *       milestones={data.progress.milestonesReached}
 *     />
 *   );
 * }
 * ```
 */
export function useModuleProgress(options: UseModuleProgressOptions) {
	const { slug, initialData, enabled } = options;

	return useQuery({
		queryKey: moduleProgressQueryKey(slug),
		queryFn: () => apiClient.get<SingleModuleProgressResponse>(`/modules/${slug}/progress`),
		staleTime: 2 * 60 * 1000, // 2 minutes
		gcTime: 10 * 60 * 1000, // 10 minutes
		initialData,
		enabled: enabled ?? true,
	});
}
