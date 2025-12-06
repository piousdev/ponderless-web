/**
 * Exercise admin React Query hooks
 */

import { type UseQueryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	BatchExercisesData,
	BatchExercisesResponse,
	CreateExerciseData,
	Exercise,
	ExerciseFilters,
	ExerciseStatsResponse,
	ExercisesListResponse,
	UpdateExerciseData,
} from "../exercises.types";
import {
	batchExercises,
	createExercise,
	deleteExercise,
	duplicateExercise,
	fetchExerciseById,
	fetchExerciseStats,
	fetchExercises,
	publishExercise,
	updateExercise,
} from "../services";

/**
 * Query keys factory
 */
export const exercisesQueryKeys = {
	all: ["admin", "exercises"] as const,
	list: (filters: ExerciseFilters, page: number, limit: number) =>
		["admin", "exercises", "list", filters, page, limit] as const,
	detail: (id: string) => ["admin", "exercises", "detail", id] as const,
	stats: (id: string) => ["admin", "exercises", "stats", id] as const,
};

/**
 * Fetch exercises list with filters and pagination
 */
export function useExercises(
	filters: ExerciseFilters = {},
	pagination: { page: number; limit: number } = { page: 1, limit: 20 },
	options?: Omit<UseQueryOptions<ExercisesListResponse>, "queryKey" | "queryFn">
) {
	return useQuery({
		queryKey: exercisesQueryKeys.list(filters, pagination.page, pagination.limit),
		queryFn: () => fetchExercises(filters, pagination),
		...options,
	});
}

/**
 * Fetch a single exercise by ID
 * Note: apiClient unwraps the response, so we get Exercise directly
 */
export function useExercise(
	exerciseId: string,
	options?: Omit<UseQueryOptions<Exercise>, "queryKey" | "queryFn">
) {
	return useQuery({
		queryKey: exercisesQueryKeys.detail(exerciseId),
		queryFn: () => fetchExerciseById(exerciseId),
		enabled: !!exerciseId,
		...options,
	});
}

/**
 * Fetch exercise statistics
 */
export function useExerciseStats(
	exerciseId: string,
	options?: Omit<UseQueryOptions<ExerciseStatsResponse>, "queryKey" | "queryFn">
) {
	return useQuery({
		queryKey: exercisesQueryKeys.stats(exerciseId),
		queryFn: () => fetchExerciseStats(exerciseId),
		enabled: !!exerciseId,
		...options,
	});
}

/**
 * Create exercise mutation
 */
export function useCreateExercise() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: CreateExerciseData) => createExercise(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: exercisesQueryKeys.all });
		},
	});
}

/**
 * Update exercise mutation
 */
export function useUpdateExercise() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ exerciseId, data }: { exerciseId: string; data: UpdateExerciseData }) =>
			updateExercise(exerciseId, data),
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({ queryKey: exercisesQueryKeys.all });
			queryClient.invalidateQueries({
				queryKey: exercisesQueryKeys.detail(variables.exerciseId),
			});
		},
	});
}

/**
 * Delete exercise mutation
 */
export function useDeleteExercise() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({
			exerciseId,
			confirmationToken,
		}: {
			exerciseId: string;
			confirmationToken?: string;
		}) => deleteExercise(exerciseId, confirmationToken),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: exercisesQueryKeys.all });
		},
	});
}

/**
 * Publish exercise mutation
 */
export function usePublishExercise() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (exerciseId: string) => publishExercise(exerciseId),
		onSuccess: (_, exerciseId) => {
			queryClient.invalidateQueries({ queryKey: exercisesQueryKeys.all });
			queryClient.invalidateQueries({ queryKey: exercisesQueryKeys.detail(exerciseId) });
		},
	});
}

/**
 * Duplicate exercise mutation
 */
export function useDuplicateExercise() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (exerciseId: string) => duplicateExercise(exerciseId),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: exercisesQueryKeys.all });
		},
	});
}

/**
 * Batch exercises mutation
 */
export function useBatchExercises() {
	const queryClient = useQueryClient();

	return useMutation<BatchExercisesResponse, Error, BatchExercisesData>({
		mutationFn: (data) => batchExercises(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: exercisesQueryKeys.all });
		},
	});
}
