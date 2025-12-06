/**
 * API Client Module
 *
 * Typed fetch wrapper for making requests to the backend API.
 *
 * @example
 * ```ts
 * import { api, apiClient } from '@/lib/api';
 *
 * // Using the generic api function
 * const user = await api<User>('/users/1');
 *
 * // Using convenience methods
 * const users = await apiClient.get<User[]>('/users');
 * const newUser = await apiClient.post<User>('/users', { name: 'John' });
 * ```
 */

export { ApiClientError, api, apiClient } from "./client";
export type {
	ApiError,
	ApiRequestOptions,
	ApiResponse,
	PaginatedResponse,
	PaginationParams,
} from "./client.types";

// Re-export all API response types
export type * from "./types";
