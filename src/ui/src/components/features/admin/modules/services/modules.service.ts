/**
 * Admin Modules API Service
 *
 * API calls for module management operations.
 */

import { apiClient } from "@/lib/api";
import type {
	BatchModulesData,
	BatchModulesResponse,
	CreateModuleData,
	DeleteModuleResponse,
	Module,
	ModuleDetailResponse,
	ModuleExercisesResponse,
	ModuleFilters,
	ModulesListResponse,
	ReorderModulesData,
	ReorderModulesResponse,
	UpdateModuleData,
} from "../modules.types";

interface PaginationParams {
	readonly page?: number;
	readonly limit?: number;
	readonly sortBy?: string;
	readonly sortOrder?: "asc" | "desc";
}

/**
 * Fetch paginated list of modules with optional filters
 */
export async function fetchModules(
	filters: ModuleFilters = {},
	pagination: PaginationParams = {}
): Promise<ModulesListResponse> {
	const params: Record<string, string | number | boolean | undefined> = {
		...pagination,
		...filters,
	};

	return apiClient.get<ModulesListResponse>("/admin/modules", { params });
}

/**
 * Fetch a single module by ID with stats
 */
export async function fetchModuleById(moduleId: string): Promise<ModuleDetailResponse> {
	return apiClient.get<ModuleDetailResponse>(`/admin/modules/${moduleId}`);
}

/**
 * Fetch exercises for a module
 */
export async function fetchModuleExercises(
	moduleId: string,
	pagination: PaginationParams = {}
): Promise<ModuleExercisesResponse> {
	return apiClient.get<ModuleExercisesResponse>(`/admin/modules/${moduleId}/exercises`, {
		params: pagination as Record<string, string | number | boolean | undefined>,
	});
}

/**
 * Create a new module
 */
export async function createModule(
	data: CreateModuleData
): Promise<{ success: boolean; data: Module }> {
	return apiClient.post(`/admin/modules`, data);
}

/**
 * Update module data
 */
export async function updateModule(
	moduleId: string,
	data: UpdateModuleData
): Promise<{ success: boolean; data: Module }> {
	return apiClient.patch(`/admin/modules/${moduleId}`, data);
}

/**
 * Delete (soft) a module
 */
export async function deleteModule(moduleId: string): Promise<DeleteModuleResponse> {
	return apiClient.delete(`/admin/modules/${moduleId}`);
}

/**
 * Reorder modules
 */
export async function reorderModules(data: ReorderModulesData): Promise<ReorderModulesResponse> {
	return apiClient.post(`/admin/modules/reorder`, data);
}

/**
 * Perform batch action on multiple modules
 */
export async function batchModules(data: BatchModulesData): Promise<BatchModulesResponse> {
	return apiClient.post(`/admin/modules/batch`, data);
}
