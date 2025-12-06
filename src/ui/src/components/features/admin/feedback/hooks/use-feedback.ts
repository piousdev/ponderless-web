/**
 * Feedback Management Hooks
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	AppFeedback,
	BatchFeedbackRequest,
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
import {
	batchFeedbackAction,
	fetchAppFeedback,
	fetchExerciseFeedback,
	fetchFeedbackStats,
	respondToFeedback,
	updateAppFeedback,
	updateExerciseFeedback,
} from "../services";

// ============================================================================
// Query Keys
// ============================================================================

const FEEDBACK_BASE = ["admin-feedback"] as const;
const EXERCISE_BASE = [...FEEDBACK_BASE, "exercise"] as const;
const APP_BASE = [...FEEDBACK_BASE, "app"] as const;

export const feedbackQueryKeys = {
	all: FEEDBACK_BASE,
	stats: (params?: FeedbackStatsParams) => [...FEEDBACK_BASE, "stats", params] as const,
	exercise: {
		all: EXERCISE_BASE,
		list: (params?: ListExerciseFeedbackParams) => [...EXERCISE_BASE, "list", params] as const,
		detail: (id: string) => [...EXERCISE_BASE, "detail", id] as const,
	},
	app: {
		all: APP_BASE,
		list: (params?: ListAppFeedbackParams) => [...APP_BASE, "list", params] as const,
		detail: (id: string) => [...APP_BASE, "detail", id] as const,
	},
} as const;

// ============================================================================
// Stats Hook
// ============================================================================

export function useFeedbackStats(params?: FeedbackStatsParams) {
	return useQuery<FeedbackStats>({
		queryKey: feedbackQueryKeys.stats(params),
		queryFn: () => fetchFeedbackStats(params),
		staleTime: 60 * 1000, // 1 minute
		refetchInterval: 60 * 1000, // Auto-refresh every minute
	});
}

// ============================================================================
// Exercise Feedback Hooks
// ============================================================================

export function useExerciseFeedbackList(params?: ListExerciseFeedbackParams) {
	return useQuery<PaginatedResponse<ExerciseFeedback>>({
		queryKey: feedbackQueryKeys.exercise.list(params),
		queryFn: () => fetchExerciseFeedback(params),
		staleTime: 30 * 1000,
	});
}

export function useUpdateExerciseFeedback() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ id, data }: { id: string; data: UpdateExerciseFeedbackRequest }) =>
			updateExerciseFeedback(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.exercise.all });
			queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.stats() });
		},
	});
}

// ============================================================================
// App Feedback Hooks
// ============================================================================

export function useAppFeedbackList(params?: ListAppFeedbackParams) {
	return useQuery<PaginatedResponse<AppFeedback>>({
		queryKey: feedbackQueryKeys.app.list(params),
		queryFn: () => fetchAppFeedback(params),
		staleTime: 30 * 1000,
	});
}

export function useUpdateAppFeedback() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ id, data }: { id: string; data: UpdateAppFeedbackRequest }) =>
			updateAppFeedback(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.app.all });
			queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.stats() });
		},
	});
}

// ============================================================================
// Common Actions
// ============================================================================

export function useRespondToFeedback() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({
			type,
			id,
			data,
		}: {
			type: "exercise" | "app";
			id: string;
			data: RespondToFeedbackRequest;
		}) => respondToFeedback(type, id, data),
		onSuccess: (_data, variables) => {
			if (variables.type === "exercise") {
				queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.exercise.all });
			} else {
				queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.app.all });
			}
			queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.stats() });
		},
	});
}

export function useBatchFeedbackAction() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: BatchFeedbackRequest) => batchFeedbackAction(data),
		onSuccess: (_data, variables) => {
			if (variables.feedbackType === "exercise") {
				queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.exercise.all });
			} else {
				queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.app.all });
			}
			queryClient.invalidateQueries({ queryKey: feedbackQueryKeys.stats() });
		},
	});
}
