import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import type { SubscriptionResponse } from "@/lib/api/types/subscription";

/**
 * Query key for subscription data
 */
export const subscriptionQueryKey = ["subscription", "me"] as const;

/**
 * Options for the useSubscription hook
 */
export interface UseSubscriptionOptions {
	readonly initialData?: SubscriptionResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch the current user's subscription status
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useSubscription();
 *
 * if (data?.subscription?.isActive) {
 *   return <PremiumContent />;
 * }
 * return <UpgradePrompt />;
 * ```
 */
export function useSubscription(options?: UseSubscriptionOptions) {
	return useQuery({
		queryKey: subscriptionQueryKey,
		queryFn: () => apiClient.get<SubscriptionResponse>("/subscriptions/me"),
		staleTime: 5 * 60 * 1000, // 5 minutes
		gcTime: 10 * 60 * 1000, // 10 minutes
		initialData: options?.initialData,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Derived helper to check if user has premium access
 * Includes active, trialing, and past_due (grace period) statuses
 */
export function isPremiumUser(data: SubscriptionResponse | undefined): boolean {
	if (!data?.subscription) return false;
	return data.subscription.isActive;
}
