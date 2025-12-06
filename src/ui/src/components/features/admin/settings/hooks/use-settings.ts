/**
 * Settings Hooks
 *
 * React Query hooks for Settings admin functionality
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	batchUpdateSettings,
	createSetting,
	deleteSetting,
	fetchSettingByKey,
	fetchSettings,
	updateSetting,
} from "../services";
import type {
	BatchSettingUpdate,
	CreateSettingData,
	Setting,
	UpdateSettingData,
} from "../settings.types";

// Query keys
export const settingQueryKeys = {
	all: ["admin", "settings"] as const,
	lists: () => [...settingQueryKeys.all, "list"] as const,
	list: (category?: string) => [...settingQueryKeys.lists(), { category }] as const,
	details: () => [...settingQueryKeys.all, "detail"] as const,
	detail: (key: string) => [...settingQueryKeys.details(), key] as const,
};

/**
 * Hook to fetch all settings
 */
export function useSettings(category?: string) {
	return useQuery({
		queryKey: settingQueryKeys.list(category),
		queryFn: () => fetchSettings(category),
	});
}

/**
 * Hook to fetch a single setting by key
 */
export function useSetting(key: string) {
	return useQuery({
		queryKey: settingQueryKeys.detail(key),
		queryFn: () => fetchSettingByKey(key),
		enabled: !!key,
	});
}

/**
 * Hook to create a setting
 */
export function useCreateSetting() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: CreateSettingData) => createSetting(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: settingQueryKeys.lists() });
		},
	});
}

/**
 * Hook to update a setting
 */
export function useUpdateSetting() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ key, data }: { key: string; data: UpdateSettingData }) =>
			updateSetting(key, data),
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({ queryKey: settingQueryKeys.lists() });
			queryClient.invalidateQueries({ queryKey: settingQueryKeys.detail(variables.key) });
		},
	});
}

/**
 * Hook to delete a setting
 */
export function useDeleteSetting() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (key: string) => deleteSetting(key),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: settingQueryKeys.lists() });
		},
	});
}

/**
 * Hook to batch update settings
 */
export function useBatchUpdateSettings() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (settings: readonly BatchSettingUpdate[]) => batchUpdateSettings(settings),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: settingQueryKeys.all });
		},
	});
}

/**
 * Optimistic update helper for settings toggle
 */
export function useOptimisticSettingUpdate() {
	const queryClient = useQueryClient();
	const updateMutation = useUpdateSetting();

	const optimisticUpdate = async (key: string, newValue: unknown) => {
		// Cancel outgoing queries
		await queryClient.cancelQueries({ queryKey: settingQueryKeys.lists() });

		// Snapshot previous value
		const previousData = queryClient.getQueryData(settingQueryKeys.lists());

		// Optimistically update
		queryClient.setQueryData(settingQueryKeys.lists(), (old: { data: Setting[] } | undefined) => {
			if (!old) return old;
			return {
				...old,
				data: old.data.map((s) => (s.key === key ? { ...s, value: newValue } : s)),
			};
		});

		try {
			await updateMutation.mutateAsync({ key, data: { value: newValue } });
		} catch {
			// Rollback on error
			queryClient.setQueryData(settingQueryKeys.lists(), previousData);
			throw new Error("Failed to update setting");
		}
	};

	return { optimisticUpdate, isPending: updateMutation.isPending };
}
