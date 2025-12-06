/**
 * Admin Users Hooks
 *
 * React Query hooks for user management with mutations.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	banUser,
	batchAction,
	changeUserRole,
	confirmBanUser,
	exportUsers,
	fetchUserActivity,
	fetchUserById,
	fetchUserSessions,
	fetchUsers,
	terminateSession,
	unbanUser,
	updateUser,
} from "../services";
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

/**
 * Query keys for users data
 */
export const usersQueryKeys = {
	all: ["admin", "users"] as const,
	list: (filters: UserFilters, page: number) => ["admin", "users", "list", filters, page] as const,
	detail: (id: string) => ["admin", "users", "detail", id] as const,
	sessions: (id: string) => ["admin", "users", "sessions", id] as const,
	activity: (id: string, page: number) => ["admin", "users", "activity", id, page] as const,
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
 * Hook for fetching paginated users list
 */
export function useUsers(
	filters: UserFilters = {},
	pagination: PaginationParams = {},
	options?: UseQueryOptions
) {
	const page = pagination.page ?? 1;

	return useQuery<UsersListResponse>({
		queryKey: usersQueryKeys.list(filters, page),
		queryFn: () => fetchUsers(filters, pagination),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook for fetching a single user by ID
 */
export function useUser(userId: string, options?: UseQueryOptions) {
	return useQuery<UserDetailResponse>({
		queryKey: usersQueryKeys.detail(userId),
		queryFn: () => fetchUserById(userId),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: (options?.enabled ?? true) && !!userId,
	});
}

/**
 * Hook for fetching user sessions
 */
export function useUserSessions(userId: string, options?: UseQueryOptions) {
	return useQuery<UserSessionsResponse>({
		queryKey: usersQueryKeys.sessions(userId),
		queryFn: () => fetchUserSessions(userId),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: (options?.enabled ?? true) && !!userId,
	});
}

/**
 * Hook for fetching user activity
 */
export function useUserActivity(
	userId: string,
	pagination: PaginationParams = {},
	options?: UseQueryOptions
) {
	const page = pagination.page ?? 1;

	return useQuery<UserActivityResponse>({
		queryKey: usersQueryKeys.activity(userId, page),
		queryFn: () => fetchUserActivity(userId, pagination),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: (options?.enabled ?? true) && !!userId,
	});
}

/**
 * Hook for updating user data
 */
export function useUpdateUser() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ userId, data }: { userId: string; data: UpdateUserData }) =>
			updateUser(userId, data),
		onSuccess: (_response, { userId }) => {
			// Invalidate user detail and list queries
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.detail(userId) });
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });
		},
	});
}

/**
 * Hook for changing user role
 */
export function useChangeUserRole() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ userId, data }: { userId: string; data: ChangeRoleData }) =>
			changeUserRole(userId, data),
		onSuccess: (_response, { userId }) => {
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.detail(userId) });
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });
		},
	});
}

/**
 * Hook for banning a user
 */
export function useBanUser() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ userId, data }: { userId: string; data: BanUserData }) => banUser(userId, data),
		onSuccess: (response, { userId }) => {
			// Only invalidate if ban was actually applied (not just confirmation required)
			if (!response.requiresConfirmation) {
				queryClient.invalidateQueries({ queryKey: usersQueryKeys.detail(userId) });
				queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });
			}
		},
	});
}

/**
 * Hook for confirming permanent ban
 */
export function useConfirmBanUser() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({
			userId,
			data,
		}: {
			userId: string;
			data: BanUserData & { confirmationToken: string };
		}) => confirmBanUser(userId, data),
		onSuccess: (_response, { userId }) => {
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.detail(userId) });
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });
		},
	});
}

/**
 * Hook for unbanning a user
 */
export function useUnbanUser() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (userId: string) => unbanUser(userId),
		onSuccess: (_response, userId) => {
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.detail(userId) });
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });
		},
	});
}

/**
 * Hook for terminating a user session
 */
export function useTerminateSession() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ userId, sessionId }: { userId: string; sessionId: string }) =>
			terminateSession(userId, sessionId),
		onSuccess: (_response, { userId }) => {
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.sessions(userId) });
		},
	});
}

/**
 * Hook for batch actions on multiple users
 */
export function useBatchAction() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: BatchActionData) => batchAction(data),
		onSuccess: () => {
			// Invalidate all user queries after batch action
			queryClient.invalidateQueries({ queryKey: usersQueryKeys.all });
		},
	});
}

/**
 * Hook for exporting users
 */
export function useExportUsers() {
	return useMutation({
		mutationFn: (filters: UserFilters = {}) => exportUsers(filters),
		onSuccess: (blob) => {
			// Create download link
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = `users-export-${new Date().toISOString().split("T")[0]}.csv`;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			URL.revokeObjectURL(url);
		},
	});
}
