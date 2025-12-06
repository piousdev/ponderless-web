/**
 * Feedback Management API Service
 */

import { apiClient } from "@/lib/api";
import type {
	AppFeedback,
	BatchFeedbackRequest,
	BatchFeedbackResponse,
	ExerciseFeedback,
	FeedbackStats,
	FeedbackStatsParams,
	ListAppFeedbackParams,
	ListExerciseFeedbackParams,
	PaginatedResponse,
	RespondToFeedbackRequest,
	UpdateAppFeedbackRequest,
	UpdateExerciseFeedbackRequest,
} from "../feedback.types";

type QueryParams = Readonly<Record<string, string | number | boolean | undefined>>;

/**
 * Fetch feedback statistics
 */
export async function fetchFeedbackStats(params?: FeedbackStatsParams): Promise<FeedbackStats> {
	return apiClient.get<FeedbackStats>("/admin/feedback/stats", {
		params: params as QueryParams,
	});
}

/**
 * Fetch exercise feedback list
 */
export async function fetchExerciseFeedback(
	params?: ListExerciseFeedbackParams
): Promise<PaginatedResponse<ExerciseFeedback>> {
	return apiClient.get<PaginatedResponse<ExerciseFeedback>>("/admin/feedback/exercise", {
		params: params as QueryParams,
	});
}

/**
 * Fetch app feedback list
 */
export async function fetchAppFeedback(
	params?: ListAppFeedbackParams
): Promise<PaginatedResponse<AppFeedback>> {
	return apiClient.get<PaginatedResponse<AppFeedback>>("/admin/feedback/app", {
		params: params as QueryParams,
	});
}

/**
 * Update exercise feedback
 */
export async function updateExerciseFeedback(
	id: string,
	data: UpdateExerciseFeedbackRequest
): Promise<ExerciseFeedback> {
	return apiClient.patch<ExerciseFeedback>(`/admin/feedback/exercise/${id}`, data);
}

/**
 * Update app feedback
 */
export async function updateAppFeedback(
	id: string,
	data: UpdateAppFeedbackRequest
): Promise<AppFeedback> {
	return apiClient.patch<AppFeedback>(`/admin/feedback/app/${id}`, data);
}

/**
 * Respond to feedback
 */
export async function respondToFeedback(
	type: "exercise" | "app",
	id: string,
	data: RespondToFeedbackRequest
): Promise<ExerciseFeedback | AppFeedback> {
	return apiClient.post<ExerciseFeedback | AppFeedback>(
		`/admin/feedback/${type}/${id}/respond`,
		data
	);
}

/**
 * Batch feedback operations
 */
export async function batchFeedbackAction(
	data: BatchFeedbackRequest
): Promise<BatchFeedbackResponse> {
	return apiClient.post<BatchFeedbackResponse>("/admin/feedback/batch", data);
}
