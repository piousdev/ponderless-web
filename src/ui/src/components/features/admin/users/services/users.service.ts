/**
 * Admin Users API Service
 *
 * API calls for user management operations.
 */

import { apiClient } from "@/lib/api";
import type {
	BanUserData,
	BatchActionData,
	ChangeRoleData,
	UpdateUserData,
	UserActivityResponse,
	UserDetailResponse,
	UserFilters,
	UserSessionsResponse,
	UsersListResponse,
} from "../users.types";

interface PaginationParams {
	page?: number;
	limit?: number;
	sortBy?: string;
	sortOrder?: "asc" | "desc";
}

/**
 * Fetch paginated list of users with optional filters
 */
export async function fetchUsers(
	filters: UserFilters = {},
	pagination: PaginationParams = {}
): Promise<UsersListResponse> {
	const params: Record<string, string | number | boolean | undefined> = {
		...pagination,
		...filters,
	};

	return apiClient.get<UsersListResponse>("/admin/users", { params });
}

/**
 * Fetch a single user by ID with stats
 */
export async function fetchUserById(userId: string): Promise<UserDetailResponse> {
	return apiClient.get<UserDetailResponse>(`/admin/users/${userId}`);
}

/**
 * Fetch user's active sessions
 */
export async function fetchUserSessions(userId: string): Promise<UserSessionsResponse> {
	return apiClient.get<UserSessionsResponse>(`/admin/users/${userId}/sessions`);
}

/**
 * Fetch user's activity log
 */
export async function fetchUserActivity(
	userId: string,
	pagination: PaginationParams = {}
): Promise<UserActivityResponse> {
	return apiClient.get<UserActivityResponse>(`/admin/users/${userId}/activity`, {
		params: pagination as Record<string, string | number | boolean | undefined>,
	});
}

/**
 * Update user profile data
 */
export async function updateUser(
	userId: string,
	data: UpdateUserData
): Promise<UserDetailResponse> {
	return apiClient.patch<UserDetailResponse>(`/admin/users/${userId}`, data);
}

/**
 * Change user role
 */
export async function changeUserRole(
	userId: string,
	data: ChangeRoleData
): Promise<UserDetailResponse> {
	return apiClient.patch<UserDetailResponse>(`/admin/users/${userId}/role`, data);
}

/**
 * Ban a user (returns confirmation token for permanent bans)
 */
export async function banUser(
	userId: string,
	data: BanUserData
): Promise<{ success: boolean; requiresConfirmation?: boolean; confirmationToken?: string }> {
	return apiClient.post(`/admin/users/${userId}/ban`, data);
}

/**
 * Confirm permanent ban with token
 */
export async function confirmBanUser(
	userId: string,
	data: BanUserData & { confirmationToken: string }
): Promise<UserDetailResponse> {
	return apiClient.post<UserDetailResponse>(`/admin/users/${userId}/ban`, data);
}

/**
 * Unban a user
 */
export async function unbanUser(userId: string): Promise<UserDetailResponse> {
	return apiClient.post<UserDetailResponse>(`/admin/users/${userId}/unban`);
}

/**
 * Terminate a specific user session
 */
export async function terminateSession(
	userId: string,
	sessionId: string
): Promise<{ success: boolean }> {
	return apiClient.delete(`/admin/users/${userId}/sessions/${sessionId}`);
}

/**
 * Perform batch action on multiple users
 */
export async function batchAction(
	data: BatchActionData
): Promise<{ success: boolean; processed: number; failed: number }> {
	return apiClient.post("/admin/users/batch", data);
}

/**
 * Export users data as CSV (returns blob URL)
 */
export async function exportUsers(filters: UserFilters = {}): Promise<Blob> {
	const params = new URLSearchParams();
	if (filters.search) params.set("search", filters.search);
	if (filters.role) params.set("role", filters.role);
	if (filters.status) params.set("status", filters.status);
	if (filters.emailVerified !== undefined)
		params.set("emailVerified", String(filters.emailVerified));

	const queryString = params.toString();
	const url = `/admin/users/export${queryString ? `?${queryString}` : ""}`;

	// Use fetch directly for blob response
	const response = await fetch(`${import.meta.env.PUBLIC_API_URL}${url}`, {
		credentials: "include",
	});

	if (!response.ok) {
		throw new Error("Failed to export users");
	}

	return response.blob();
}
