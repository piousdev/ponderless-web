/**
 * Plans Hooks
 *
 * React Query hooks for Plans admin functionality
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { CreatePlanData, ListPlansParams, UpdatePlanData } from "../plans.types";
import {
	createPlan,
	deletePlan,
	fetchPlanById,
	fetchPlanSubscribers,
	fetchPlans,
	updatePlan,
} from "../services";

// Query keys
export const planKeys = {
	all: ["plans"] as const,
	lists: () => [...planKeys.all, "list"] as const,
	list: (params?: ListPlansParams) => [...planKeys.lists(), params] as const,
	details: () => [...planKeys.all, "detail"] as const,
	detail: (id: string) => [...planKeys.details(), id] as const,
	subscribers: (id: string, params?: { page?: number; limit?: number }) =>
		[...planKeys.detail(id), "subscribers", params] as const,
};

/**
 * Hook to fetch plans list
 */
export function usePlans(params?: ListPlansParams) {
	return useQuery({
		queryKey: planKeys.list(params),
		queryFn: () => fetchPlans(params),
	});
}

/**
 * Hook to fetch a single plan
 */
export function usePlan(id: string) {
	return useQuery({
		queryKey: planKeys.detail(id),
		queryFn: () => fetchPlanById(id),
		enabled: !!id,
	});
}

/**
 * Hook to fetch plan subscribers
 */
export function usePlanSubscribers(id: string, params?: { page?: number; limit?: number }) {
	return useQuery({
		queryKey: planKeys.subscribers(id, params),
		queryFn: () => fetchPlanSubscribers(id, params),
		enabled: !!id,
	});
}

/**
 * Hook to create a plan
 */
export function useCreatePlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: CreatePlanData) => createPlan(data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: planKeys.lists() });
			toast.success("Plan created successfully");
		},
		onError: (error: Error) => {
			toast.error(error.message || "Failed to create plan");
		},
	});
}

/**
 * Hook to update a plan
 */
export function useUpdatePlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ id, data }: { id: string; data: UpdatePlanData }) => updatePlan(id, data),
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({ queryKey: planKeys.lists() });
			queryClient.invalidateQueries({ queryKey: planKeys.detail(variables.id) });
			toast.success("Plan updated successfully");
		},
		onError: (error: Error) => {
			toast.error(error.message || "Failed to update plan");
		},
	});
}

/**
 * Hook to delete a plan
 */
export function useDeletePlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (id: string) => deletePlan(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: planKeys.lists() });
			toast.success("Plan archived successfully");
		},
		onError: (error: Error) => {
			toast.error(error.message || "Failed to archive plan");
		},
	});
}
