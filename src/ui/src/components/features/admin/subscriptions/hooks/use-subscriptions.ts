/**
 * Subscriptions Hooks
 *
 * React Query hooks for subscription data fetching and mutations
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	cancelSubscription,
	extendSubscription,
	fetchPlans,
	fetchSubscription,
	fetchSubscriptionStats,
	fetchSubscriptions,
	resumeSubscription,
} from "../services";
import type {
	CancelSubscriptionData,
	ExtendSubscriptionData,
	ResumeSubscriptionData,
	SubscriptionFilters,
} from "../subscriptions.types";

/**
 * Query keys
 */
export const subscriptionQueryKeys = {
	all: ["subscriptions"] as const,
	list: (filters?: SubscriptionFilters) => [...subscriptionQueryKeys.all, "list", filters] as const,
	detail: (id: string) => [...subscriptionQueryKeys.all, "detail", id] as const,
	stats: () => [...subscriptionQueryKeys.all, "stats"] as const,
	plans: () => [...subscriptionQueryKeys.all, "plans"] as const,
};

/**
 * Fetch subscriptions list
 */
export function useSubscriptions(filters?: SubscriptionFilters) {
	return useQuery({
		queryKey: subscriptionQueryKeys.list(filters),
		queryFn: () => fetchSubscriptions(filters),
	});
}

/**
 * Fetch subscription detail
 */
export function useSubscription(id: string | null) {
	return useQuery({
		queryKey: subscriptionQueryKeys.detail(id ?? ""),
		queryFn: () => fetchSubscription(id as string),
		enabled: !!id,
	});
}

/**
 * Fetch subscription stats
 */
export function useSubscriptionStats() {
	return useQuery({
		queryKey: subscriptionQueryKeys.stats(),
		queryFn: fetchSubscriptionStats,
		refetchInterval: 60 * 1000, // Refresh every minute
	});
}

/**
 * Fetch available plans
 */
export function usePlans() {
	return useQuery({
		queryKey: subscriptionQueryKeys.plans(),
		queryFn: fetchPlans,
		staleTime: 5 * 60 * 1000, // 5 minutes
	});
}

/**
 * Cancel subscription mutation
 */
export function useCancelSubscription() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ id, data }: { id: string; data: CancelSubscriptionData }) =>
			cancelSubscription(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: subscriptionQueryKeys.all });
		},
	});
}

/**
 * Extend subscription mutation
 */
export function useExtendSubscription() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ id, data }: { id: string; data: ExtendSubscriptionData }) =>
			extendSubscription(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: subscriptionQueryKeys.all });
		},
	});
}

/**
 * Resume subscription mutation
 */
export function useResumeSubscription() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ id, data }: { id: string; data: ResumeSubscriptionData }) =>
			resumeSubscription(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: subscriptionQueryKeys.all });
		},
	});
}
