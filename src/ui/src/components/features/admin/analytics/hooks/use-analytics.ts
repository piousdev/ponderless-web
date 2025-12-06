/**
 * Analytics Hooks
 */

import { useQuery } from "@tanstack/react-query";
import type {
	AnalyticsQueryParams,
	ExerciseAnalytics,
	RevenueAnalytics,
	UserAnalytics,
} from "../analytics.types";
import { fetchExerciseAnalytics, fetchRevenueAnalytics, fetchUserAnalytics } from "../services";

// ============================================================================
// Query Keys
// ============================================================================

const ANALYTICS_BASE = ["admin-analytics"] as const;

export const analyticsQueryKeys = {
	all: ANALYTICS_BASE,
	users: (params?: AnalyticsQueryParams) => [...ANALYTICS_BASE, "users", params] as const,
	exercises: (params?: AnalyticsQueryParams) => [...ANALYTICS_BASE, "exercises", params] as const,
	revenue: (params?: AnalyticsQueryParams) => [...ANALYTICS_BASE, "revenue", params] as const,
} as const;

// ============================================================================
// User Analytics Hook
// ============================================================================

export function useUserAnalytics(params?: AnalyticsQueryParams) {
	return useQuery<UserAnalytics>({
		queryKey: analyticsQueryKeys.users(params),
		queryFn: () => fetchUserAnalytics(params),
		staleTime: 5 * 60 * 1000, // 5 minutes
		refetchInterval: 5 * 60 * 1000, // Auto-refresh every 5 minutes
	});
}

// ============================================================================
// Exercise Analytics Hook
// ============================================================================

export function useExerciseAnalytics(params?: AnalyticsQueryParams) {
	return useQuery<ExerciseAnalytics>({
		queryKey: analyticsQueryKeys.exercises(params),
		queryFn: () => fetchExerciseAnalytics(params),
		staleTime: 5 * 60 * 1000, // 5 minutes
		refetchInterval: 5 * 60 * 1000, // Auto-refresh every 5 minutes
	});
}

// ============================================================================
// Revenue Analytics Hook
// ============================================================================

export function useRevenueAnalytics(params?: AnalyticsQueryParams) {
	return useQuery<RevenueAnalytics>({
		queryKey: analyticsQueryKeys.revenue(params),
		queryFn: () => fetchRevenueAnalytics(params),
		staleTime: 5 * 60 * 1000, // 5 minutes
		refetchInterval: 5 * 60 * 1000, // Auto-refresh every 5 minutes
	});
}
