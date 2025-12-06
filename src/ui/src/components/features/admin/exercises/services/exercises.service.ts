/**
 * Exercise admin API service
 */

import { apiClient } from "@/lib/api";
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

const EXERCISES_BASE = "/admin/exercises";

/**
 * Build query params from filters and pagination
 */
function buildQueryParams(
	filters: ExerciseFilters,
	pagination: { page: number; limit: number }
): Record<string, string | number | boolean | undefined> {
	return {
		page: pagination.page,
		limit: pagination.limit,
		moduleId: filters.moduleId,
		type: filters.type,
		difficulty: filters.difficulty,
		includeInactive: filters.includeInactive,
	};
}

/**
 * Fetch exercises with filters and pagination
 */
export async function fetchExercises(
	filters: ExerciseFilters = {},
	pagination: { page: number; limit: number } = { page: 1, limit: 20 }
): Promise<ExercisesListResponse> {
	const params = buildQueryParams(filters, pagination);
	return apiClient.get<ExercisesListResponse>(EXERCISES_BASE, { params });
}

/**
 * Fetch a single exercise by ID
 * Note: apiClient automatically unwraps { success, data } responses
 */
export async function fetchExerciseById(exerciseId: string): Promise<Exercise> {
	return apiClient.get<Exercise>(`${EXERCISES_BASE}/${exerciseId}`);
}

/**
 * Fetch exercise statistics
 */
export async function fetchExerciseStats(exerciseId: string): Promise<ExerciseStatsResponse> {
	return apiClient.get(`${EXERCISES_BASE}/${exerciseId}/stats`);
}

/**
 * Create a new exercise
 */
export async function createExercise(
	data: CreateExerciseData
): Promise<{ success: boolean; data: Exercise }> {
	return apiClient.post(EXERCISES_BASE, data);
}

/**
 * Update an existing exercise
 */
export async function updateExercise(
	exerciseId: string,
	data: UpdateExerciseData
): Promise<{ success: boolean; data: Exercise }> {
	return apiClient.patch(`${EXERCISES_BASE}/${exerciseId}`, data);
}

/**
 * Delete an exercise (soft delete by default)
 */
export async function deleteExercise(
	exerciseId: string,
	confirmationToken?: string
): Promise<{ success: boolean; message?: string; confirmation?: unknown }> {
	if (confirmationToken) {
		return apiClient.delete(`${EXERCISES_BASE}/${exerciseId}`, {
			params: { confirmationToken },
		});
	}
	return apiClient.delete(`${EXERCISES_BASE}/${exerciseId}`);
}

/**
 * Publish an exercise
 */
export async function publishExercise(
	exerciseId: string
): Promise<{ success: boolean; data: Exercise }> {
	return apiClient.post(`${EXERCISES_BASE}/${exerciseId}/publish`, {});
}

/**
 * Duplicate an exercise
 */
export async function duplicateExercise(
	exerciseId: string
): Promise<{ success: boolean; data: Exercise }> {
	return apiClient.post(`${EXERCISES_BASE}/${exerciseId}/duplicate`, {});
}

/**
 * Batch operations on exercises
 */
export async function batchExercises(data: BatchExercisesData): Promise<BatchExercisesResponse> {
	return apiClient.post(`${EXERCISES_BASE}/batch`, data);
}
