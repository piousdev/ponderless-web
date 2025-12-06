/**
 * Feature Flags Hooks
 *
 * React Query hooks for feature flags management
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	CreateFeatureFlagData,
	FeatureFlagDetailResponse,
	FeatureFlagsListResponse,
	UpdateFeatureFlagData,
} from "../feature-flags.types";
import {
	createFeatureFlag,
	deleteFeatureFlag,
	fetchFeatureFlagByKey,
	fetchFeatureFlags,
	toggleFeatureFlag,
	updateFeatureFlag,
} from "../services";

// ============================================================================
// Query Keys
// ============================================================================

export const featureFlagQueryKeys = {
	all: ["admin", "feature-flags"] as const,
	list: () => ["admin", "feature-flags", "list"] as const,
	detail: (key: string) => ["admin", "feature-flags", "detail", key] as const,
} as const;

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch list of feature flags
 */
export function useFeatureFlags(options?: { enabled?: boolean }) {
	return useQuery<FeatureFlagsListResponse>({
		queryKey: featureFlagQueryKeys.list(),
		queryFn: () => fetchFeatureFlags(),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook to fetch a single feature flag by key
 */
export function useFeatureFlag(key: string, options?: { enabled?: boolean }) {
	return useQuery<FeatureFlagDetailResponse>({
		queryKey: featureFlagQueryKeys.detail(key),
		queryFn: () => fetchFeatureFlagByKey(key),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: (options?.enabled ?? true) && !!key,
	});
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to create a new feature flag
 */
export function useCreateFeatureFlag() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: CreateFeatureFlagData) => createFeatureFlag(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: featureFlagQueryKeys.all });
		},
	});
}

/**
 * Hook to update an existing feature flag
 */
export function useUpdateFeatureFlag() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ key, data }: { key: string; data: UpdateFeatureFlagData }) =>
			updateFeatureFlag(key, data),
		onSuccess: (_response, { key }) => {
			queryClient.invalidateQueries({ queryKey: featureFlagQueryKeys.detail(key) });
			queryClient.invalidateQueries({ queryKey: featureFlagQueryKeys.all });
		},
	});
}

/**
 * Hook to delete a feature flag
 */
export function useDeleteFeatureFlag() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (key: string) => deleteFeatureFlag(key),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: featureFlagQueryKeys.all });
		},
	});
}

/**
 * Hook to toggle a feature flag's enabled state
 */
export function useToggleFeatureFlag() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
			toggleFeatureFlag(key, enabled),
		onSuccess: (_response, { key }) => {
			queryClient.invalidateQueries({ queryKey: featureFlagQueryKeys.detail(key) });
			queryClient.invalidateQueries({ queryKey: featureFlagQueryKeys.all });
		},
	});
}
