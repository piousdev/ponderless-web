/**
 * Plans Service
 *
 * API calls for Plans admin functionality
 */

import { apiClient } from "@/lib/api";
import type {
	CreatePlanData,
	ListPlansParams,
	PlanDeleteResponse,
	PlanDetailResponse,
	PlanMutationResponse,
	PlanSubscribersResponse,
	PlansListResponse,
	UpdatePlanData,
} from "../plans.types";

const BASE_PATH = "/admin/plans";

/**
 * Fetch all plans with pagination
 */
export async function fetchPlans(params?: ListPlansParams): Promise<PlansListResponse> {
	const searchParams = new URLSearchParams();

	if (params?.page) searchParams.set("page", String(params.page));
	if (params?.limit) searchParams.set("limit", String(params.limit));
	if (params?.active) searchParams.set("active", params.active);
	if (params?.interval) searchParams.set("interval", params.interval);

	const url = searchParams.toString() ? `${BASE_PATH}?${searchParams.toString()}` : BASE_PATH;
	return apiClient.get<PlansListResponse>(url);
}

/**
 * Fetch a single plan by ID
 */
export async function fetchPlanById(id: string): Promise<PlanDetailResponse> {
	return apiClient.get<PlanDetailResponse>(`${BASE_PATH}/${id}`);
}

/**
 * Create a new plan
 */
export async function createPlan(data: CreatePlanData): Promise<PlanMutationResponse> {
	return apiClient.post<PlanMutationResponse>(BASE_PATH, data);
}

/**
 * Update an existing plan
 */
export async function updatePlan(id: string, data: UpdatePlanData): Promise<PlanMutationResponse> {
	return apiClient.patch<PlanMutationResponse>(`${BASE_PATH}/${id}`, data);
}

/**
 * Delete a plan (soft delete)
 */
export async function deletePlan(id: string): Promise<PlanDeleteResponse> {
	return apiClient.delete<PlanDeleteResponse>(`${BASE_PATH}/${id}`);
}

/**
 * Fetch subscribers for a plan
 */
export async function fetchPlanSubscribers(
	id: string,
	params?: { page?: number; limit?: number }
): Promise<PlanSubscribersResponse> {
	const searchParams = new URLSearchParams();

	if (params?.page) searchParams.set("page", String(params.page));
	if (params?.limit) searchParams.set("limit", String(params.limit));

	const url = searchParams.toString()
		? `${BASE_PATH}/${id}/subscribers?${searchParams.toString()}`
		: `${BASE_PATH}/${id}/subscribers`;

	return apiClient.get<PlanSubscribersResponse>(url);
}
