/**
 * Admin Modules Hooks
 *
 * React Query hooks for module management with mutations.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	BatchModulesData,
	CreateModuleData,
	ModuleDetailResponse,
	ModuleExercisesResponse,
	ModuleFilters,
	ModulesListResponse,
	ReorderModulesData,
	UpdateModuleData,
} from "../modules.types";
import {
	batchModules,
	createModule,
	deleteModule,
	fetchModuleById,
	fetchModuleExercises,
	fetchModules,
	reorderModules,
	updateModule,
} from "../services";

/**
 * Query keys for modules data
 */
export const modulesQueryKeys = {
	all: ["admin", "modules"] as const,
	list: (filters: ModuleFilters, page: number) =>
		["admin", "modules", "list", filters, page] as const,
	detail: (id: string) => ["admin", "modules", "detail", id] as const,
	exercises: (id: string, page: number) => ["admin", "modules", "exercises", id, page] as const,
} as const;

/**
 * Hook options
 */
interface UseQueryOptions {
	readonly enabled?: boolean;
}

interface PaginationParams {
	readonly page?: number;
	readonly limit?: number;
	readonly sortBy?: string;
	readonly sortOrder?: "asc" | "desc";
}

/**
 * Hook for fetching paginated modules list
 */
export function useModules(
	filters: ModuleFilters = {},
	pagination: PaginationParams = {},
	options?: UseQueryOptions
) {
	const page = pagination.page ?? 1;

	return useQuery<ModulesListResponse>({
		queryKey: modulesQueryKeys.list(filters, page),
		queryFn: () => fetchModules(filters, pagination),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook for fetching a single module by ID
 */
export function useModule(moduleId: string, options?: UseQueryOptions) {
	return useQuery<ModuleDetailResponse>({
		queryKey: modulesQueryKeys.detail(moduleId),
		queryFn: () => fetchModuleById(moduleId),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: (options?.enabled ?? true) && !!moduleId,
	});
}

/**
 * Hook for fetching module exercises
 */
export function useModuleExercises(
	moduleId: string,
	pagination: PaginationParams = {},
	options?: UseQueryOptions
) {
	const page = pagination.page ?? 1;

	return useQuery<ModuleExercisesResponse>({
		queryKey: modulesQueryKeys.exercises(moduleId, page),
		queryFn: () => fetchModuleExercises(moduleId, pagination),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: (options?.enabled ?? true) && !!moduleId,
	});
}

/**
 * Hook for creating a module
 */
export function useCreateModule() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: CreateModuleData) => createModule(data),
		onSuccess: () => {
			// Invalidate modules list queries
			queryClient.invalidateQueries({ queryKey: modulesQueryKeys.all });
		},
	});
}

/**
 * Hook for updating module data
 */
export function useUpdateModule() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ moduleId, data }: { moduleId: string; data: UpdateModuleData }) =>
			updateModule(moduleId, data),
		onSuccess: (_response, { moduleId }) => {
			// Invalidate module detail and list queries
			queryClient.invalidateQueries({ queryKey: modulesQueryKeys.detail(moduleId) });
			queryClient.invalidateQueries({ queryKey: modulesQueryKeys.all });
		},
	});
}

/**
 * Hook for deleting a module
 */
export function useDeleteModule() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (moduleId: string) => deleteModule(moduleId),
		onSuccess: (_response, moduleId) => {
			// Invalidate module detail and list queries
			queryClient.invalidateQueries({ queryKey: modulesQueryKeys.detail(moduleId) });
			queryClient.invalidateQueries({ queryKey: modulesQueryKeys.all });
		},
	});
}

/**
 * Hook for reordering modules
 */
export function useReorderModules() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: ReorderModulesData) => reorderModules(data),
		onSuccess: () => {
			// Invalidate all module queries after reorder
			queryClient.invalidateQueries({ queryKey: modulesQueryKeys.all });
		},
	});
}

/**
 * Hook for batch actions on multiple modules
 */
export function useBatchModules() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: BatchModulesData) => batchModules(data),
		onSuccess: () => {
			// Invalidate all module queries after batch action
			queryClient.invalidateQueries({ queryKey: modulesQueryKeys.all });
		},
	});
}
