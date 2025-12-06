/**
 * Settings Service
 *
 * API calls for Settings admin functionality
 */

import { apiClient } from "@/lib/api";
import type {
	BatchSettingsResponse,
	BatchSettingUpdate,
	CreateSettingData,
	SettingDetailResponse,
	SettingMutationResponse,
	SettingsListResponse,
	UpdateSettingData,
} from "../settings.types";

const BASE_PATH = "/admin/settings";

/**
 * Fetch all settings
 */
export async function fetchSettings(category?: string): Promise<SettingsListResponse> {
	const params = new URLSearchParams();
	if (category) params.set("category", category);

	const url = params.toString() ? `${BASE_PATH}?${params.toString()}` : BASE_PATH;
	return apiClient.get<SettingsListResponse>(url);
}

/**
 * Fetch a single setting by key
 */
export async function fetchSettingByKey(key: string): Promise<SettingDetailResponse> {
	return apiClient.get<SettingDetailResponse>(`${BASE_PATH}/${key}`);
}

/**
 * Create a new setting
 */
export async function createSetting(data: CreateSettingData): Promise<SettingMutationResponse> {
	return apiClient.post<SettingMutationResponse>(BASE_PATH, data);
}

/**
 * Update an existing setting
 */
export async function updateSetting(
	key: string,
	data: UpdateSettingData
): Promise<SettingMutationResponse> {
	return apiClient.patch<SettingMutationResponse>(`${BASE_PATH}/${key}`, data);
}

/**
 * Delete a setting
 */
export async function deleteSetting(key: string): Promise<{ success: boolean; message: string }> {
	return apiClient.delete<{ success: boolean; message: string }>(`${BASE_PATH}/${key}`);
}

/**
 * Batch update settings
 */
export async function batchUpdateSettings(
	settings: readonly BatchSettingUpdate[]
): Promise<BatchSettingsResponse> {
	return apiClient.post<BatchSettingsResponse>(`${BASE_PATH}/batch`, { settings });
}
