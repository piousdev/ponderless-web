import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import type {
	GetExerciseResponse,
	ListExercisesParams,
	ListExercisesResponse,
} from "@/lib/api/types/exercise";

/**
 * Query keys for exercises
 */
export const exerciseQueryKey = {
	all: ["exercises"] as const,
	lists: () => [...exerciseQueryKey.all, "list"] as const,
	list: (filters?: ListExercisesParams) => [...exerciseQueryKey.lists(), filters] as const,
	details: () => [...exerciseQueryKey.all, "detail"] as const,
	detail: (id: string) => [...exerciseQueryKey.details(), id] as const,
} as const;

/**
 * Options for useExercise hook
 */
export interface UseExerciseOptions {
	readonly enabled?: boolean;
}

/**
 * Options for useExercises (list) hook
 */
export interface UseExercisesOptions extends ListExercisesParams {
	readonly enabled?: boolean;
}

/**
 * Hook to fetch a single exercise by ID
 *
 * Returns full exercise details including content, instructions, and user's attempt history.
 *
 * @example
 * ```tsx
 * const { data, isLoading, error } = useExercise(exerciseId);
 *
 * if (data) {
 *   const { exercise, userAttempts } = data;
 *   return (
 *     <div>
 *       <h1>{exercise.title}</h1>
 *       <p>Best score: {userAttempts?.bestScore}</p>
 *       <ExerciseContent content={exercise.content} />
 *     </div>
 *   );
 * }
 * ```
 */
export function useExercise(exerciseId: string, options?: UseExerciseOptions) {
	return useQuery({
		queryKey: exerciseQueryKey.detail(exerciseId),
		queryFn: async () => {
			const response = await apiClient.get<GetExerciseResponse>(`/exercises/${exerciseId}`);
			return response;
		},
		staleTime: 5 * 60 * 1000, // 5 minutes - exercise content rarely changes
		gcTime: 30 * 60 * 1000, // 30 minutes
		enabled: (options?.enabled ?? true) && Boolean(exerciseId),
	});
}

/**
 * Hook to list exercises with pagination and filtering
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useExercises({
 *   moduleSlug: 'cognitive-biases',
 *   difficulty: 'medium',
 *   page: 1,
 *   limit: 20,
 * });
 *
 * if (data) {
 *   return (
 *     <ExerciseGrid
 *       exercises={data.exercises}
 *       pagination={data.pagination}
 *     />
 *   );
 * }
 * ```
 */
export function useExercises(options?: UseExercisesOptions) {
	const {
		enabled = true,
		page = 1,
		limit = 20,
		moduleId,
		moduleSlug,
		level,
		difficulty,
		type,
	} = options ?? {};

	const filters: ListExercisesParams = {
		page,
		limit,
		moduleId,
		moduleSlug,
		level,
		difficulty,
		type,
	};

	return useQuery({
		queryKey: exerciseQueryKey.list(filters),
		queryFn: async () => {
			const params = new URLSearchParams();
			params.set("page", page.toString());
			params.set("limit", limit.toString());
			if (moduleId) params.set("moduleId", moduleId);
			if (moduleSlug) params.set("moduleSlug", moduleSlug);
			if (level !== undefined) params.set("level", level.toString());
			if (difficulty) params.set("difficulty", difficulty);
			if (type) params.set("type", type);

			const response = await apiClient.get<ListExercisesResponse>(
				`/exercises?${params.toString()}`
			);
			return response;
		},
		staleTime: 2 * 60 * 1000, // 2 minutes
		gcTime: 10 * 60 * 1000, // 10 minutes
		enabled,
	});
}
