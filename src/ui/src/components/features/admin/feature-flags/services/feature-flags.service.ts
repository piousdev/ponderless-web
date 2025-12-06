/**
 * Feature Flags Service
 *
 * API calls for feature flags management
 */

import { apiClient } from "@/lib/api";
import type {
	CreateFeatureFlagData,
	FeatureFlagDeleteResponse,
	FeatureFlagDetailResponse,
	FeatureFlagMutationResponse,
	FeatureFlagsListResponse,
	UpdateFeatureFlagData,
} from "../feature-flags.types";

const BASE_PATH = "/admin/feature-flags";

/**
 * Fetch list of feature flags
 */
export async function fetchFeatureFlags(): Promise<FeatureFlagsListResponse> {
	return apiClient.get<FeatureFlagsListResponse>(BASE_PATH);
}

/**
 * Fetch a single feature flag by key
 */
export async function fetchFeatureFlagByKey(key: string): Promise<FeatureFlagDetailResponse> {
	return apiClient.get<FeatureFlagDetailResponse>(`${BASE_PATH}/${key}`);
}

/**
 * Create a new feature flag
 */
export async function createFeatureFlag(
	data: CreateFeatureFlagData
): Promise<FeatureFlagMutationResponse> {
	return apiClient.post<FeatureFlagMutationResponse>(BASE_PATH, data);
}

/**
 * Update an existing feature flag
 */
export async function updateFeatureFlag(
	key: string,
	data: UpdateFeatureFlagData
): Promise<FeatureFlagMutationResponse> {
	return apiClient.patch<FeatureFlagMutationResponse>(`${BASE_PATH}/${key}`, data);
}

/**
 * Delete a feature flag
 */
export async function deleteFeatureFlag(key: string): Promise<FeatureFlagDeleteResponse> {
	return apiClient.delete<FeatureFlagDeleteResponse>(`${BASE_PATH}/${key}`);
}

/**
 * Toggle a feature flag's enabled state
 */
export async function toggleFeatureFlag(
	key: string,
	enabled: boolean
): Promise<FeatureFlagMutationResponse> {
	return apiClient.patch<FeatureFlagMutationResponse>(`${BASE_PATH}/${key}`, { enabled });
}
