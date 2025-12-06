/**
 * Subscriptions Service
 *
 * API calls for subscription management
 */

import { api } from "@/lib/api";
import type {
	CancelSubscriptionData,
	ExtendSubscriptionData,
	PlansListResponse,
	ResumeSubscriptionData,
	SubscriptionActionResponse,
	SubscriptionDetailResponse,
	SubscriptionFilters,
	SubscriptionStatsResponse,
	SubscriptionsListResponse,
} from "../subscriptions.types";

const BASE_PATH = "/admin/subscriptions";

/**
 * Fetch subscriptions with filters
 */
export async function fetchSubscriptions(
	filters?: SubscriptionFilters
): Promise<SubscriptionsListResponse> {
	const params = new URLSearchParams();

	if (filters?.page) params.set("page", String(filters.page));
	if (filters?.limit) params.set("limit", String(filters.limit));
	if (filters?.status) params.set("status", filters.status);
	if (filters?.planId) params.set("planId", filters.planId);
	if (filters?.search) params.set("search", filters.search);
	if (filters?.sortBy) params.set("sortBy", filters.sortBy);
	if (filters?.sortOrder) params.set("sortOrder", filters.sortOrder);

	const queryString = params.toString();
	const url = queryString ? `${BASE_PATH}?${queryString}` : BASE_PATH;

	return api<SubscriptionsListResponse>(url);
}

/**
 * Fetch subscription details
 */
export async function fetchSubscription(id: string): Promise<SubscriptionDetailResponse> {
	return api<SubscriptionDetailResponse>(`${BASE_PATH}/${id}`);
}

/**
 * Fetch subscription statistics
 */
export async function fetchSubscriptionStats(): Promise<SubscriptionStatsResponse> {
	return api<SubscriptionStatsResponse>(`${BASE_PATH}/stats`);
}

/**
 * Fetch available plans for filtering
 */
export async function fetchPlans(): Promise<PlansListResponse> {
	return api<PlansListResponse>(`${BASE_PATH}/plans`);
}

/**
 * Cancel a subscription
 */
export async function cancelSubscription(
	id: string,
	data: CancelSubscriptionData
): Promise<SubscriptionActionResponse> {
	return api<SubscriptionActionResponse>(`${BASE_PATH}/${id}/cancel`, {
		method: "POST",
		body: data,
	});
}

/**
 * Extend a subscription
 */
export async function extendSubscription(
	id: string,
	data: ExtendSubscriptionData
): Promise<SubscriptionActionResponse> {
	return api<SubscriptionActionResponse>(`${BASE_PATH}/${id}/extend`, {
		method: "POST",
		body: data,
	});
}

/**
 * Resume a cancelled subscription
 */
export async function resumeSubscription(
	id: string,
	data: ResumeSubscriptionData
): Promise<SubscriptionActionResponse> {
	return api<SubscriptionActionResponse>(`${BASE_PATH}/${id}/resume`, {
		method: "POST",
		body: data,
	});
}
