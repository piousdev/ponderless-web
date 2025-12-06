/**
 * Analytics API Service
 */

import { apiClient } from "@/lib/api";
import type {
	AnalyticsQueryParams,
	ExerciseAnalytics,
	RevenueAnalytics,
	UserAnalytics,
} from "../analytics.types";

type QueryParams = Readonly<Record<string, string | number | boolean | undefined>>;

/**
 * Fetch user analytics
 */
export async function fetchUserAnalytics(params?: AnalyticsQueryParams): Promise<UserAnalytics> {
	return apiClient.get<UserAnalytics>("/admin/analytics/users", {
		params: params as QueryParams,
	});
}

/**
 * Fetch exercise analytics
 */
export async function fetchExerciseAnalytics(
	params?: AnalyticsQueryParams
): Promise<ExerciseAnalytics> {
	return apiClient.get<ExerciseAnalytics>("/admin/analytics/exercises", {
		params: params as QueryParams,
	});
}

/**
 * Fetch revenue analytics
 */
export async function fetchRevenueAnalytics(
	params?: AnalyticsQueryParams
): Promise<RevenueAnalytics> {
	return apiClient.get<RevenueAnalytics>("/admin/analytics/revenue", {
		params: params as QueryParams,
	});
}
