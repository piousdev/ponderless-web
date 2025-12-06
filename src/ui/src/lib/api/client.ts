import type { ApiError, ApiRequestOptions, ApiResponse } from "./client.types";

/**
 * API base URL from environment variables.
 * Defaults to /api for same-origin proxy pattern.
 */
const getBaseUrl = (): string => {
	return import.meta.env.PUBLIC_API_URL || "/api";
};

/**
 * Build URL with query parameters.
 * Handles both absolute and relative base URLs.
 */
const buildUrl = (
	endpoint: string,
	params?: Readonly<Record<string, string | number | boolean | undefined>>
): string => {
	const base = getBaseUrl();

	// Construct path - ensure no double slashes
	const normalizedBase = base.endsWith("/") ? base.slice(0, -1) : base;
	const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
	let url = `${normalizedBase}${normalizedEndpoint}`;

	// Add query parameters
	if (params) {
		const searchParams = new URLSearchParams();
		for (const [key, value] of Object.entries(params)) {
			if (value !== undefined) {
				searchParams.set(key, String(value));
			}
		}
		const queryString = searchParams.toString();
		if (queryString) {
			url = `${url}?${queryString}`;
		}
	}

	return url;
};

/**
 * Custom error class for API errors
 */
export class ApiClientError extends Error {
	readonly status: number;
	readonly code?: string;
	readonly details?: Readonly<Record<string, readonly string[]>>;

	constructor(
		message: string,
		status: number,
		code?: string,
		details?: Readonly<Record<string, readonly string[]>>
	) {
		super(message);
		this.name = "ApiClientError";
		this.status = status;
		this.code = code;
		this.details = details;
	}
}

/**
 * Type-safe API client for making requests to the backend.
 *
 * Features:
 * - Automatic JSON serialization/deserialization
 * - Credentials included for cookie-based auth
 * - Type-safe request/response handling
 * - Query parameter support
 * - Timeout support
 *
 * @example
 * ```ts
 * // GET request
 * const users = await api<User[]>('/users');
 *
 * // POST request with body
 * const user = await api<User>('/users', {
 *   method: 'POST',
 *   body: { name: 'John', email: 'john@example.com' },
 * });
 *
 * // GET with query params
 * const results = await api<SearchResult[]>('/search', {
 *   params: { q: 'query', page: 1 },
 * });
 * ```
 */
export async function api<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
	const { method = "GET", body, headers = {}, params, timeout = 30000 } = options;

	const url = buildUrl(endpoint, params);

	const controller = new AbortController();
	const timeoutId = setTimeout(() => controller.abort(), timeout);

	try {
		const response = await fetch(url, {
			method,
			credentials: "include", // Cookies flow automatically
			headers: {
				"Content-Type": "application/json",
				Accept: "application/json",
				...headers,
			},
			body: body ? JSON.stringify(body) : undefined,
			signal: controller.signal,
		});

		clearTimeout(timeoutId);

		// Handle non-JSON responses (e.g., 204 No Content)
		const contentType = response.headers.get("content-type");
		if (!contentType?.includes("application/json")) {
			if (!response.ok) {
				throw new ApiClientError(`Request failed with status ${response.status}`, response.status);
			}
			return undefined as T;
		}

		const data = await response.json();

		if (!response.ok) {
			const error = data as ApiError;
			throw new ApiClientError(
				error.error || `Request failed with status ${response.status}`,
				response.status,
				error.code,
				error.details
			);
		}

		// Handle both wrapped and unwrapped responses
		// Only unwrap if response has exactly success + data (no additional metadata like pagination)
		if (data && typeof data === "object" && "success" in data && "data" in data) {
			const keys = Object.keys(data);
			// If there are only 'success' and 'data' keys, unwrap the response
			// Otherwise, return the full response (e.g., when pagination metadata is present)
			if (keys.length === 2 && keys.includes("success") && keys.includes("data")) {
				return (data as ApiResponse<T>).data;
			}
		}

		return data as T;
	} catch (error) {
		clearTimeout(timeoutId);

		if (error instanceof ApiClientError) {
			throw error;
		}

		if (error instanceof Error) {
			if (error.name === "AbortError") {
				throw new ApiClientError("Request timeout", 408);
			}
			throw new ApiClientError(error.message, 0);
		}

		throw new ApiClientError("Unknown error occurred", 0);
	}
}

/**
 * Convenience methods for common HTTP verbs
 */
export const apiClient = {
	get: <T>(endpoint: string, options?: Omit<ApiRequestOptions, "method" | "body">) =>
		api<T>(endpoint, { ...options, method: "GET" }),

	post: <T>(
		endpoint: string,
		body?: unknown,
		options?: Omit<ApiRequestOptions, "method" | "body">
	) => api<T>(endpoint, { ...options, method: "POST", body }),

	put: <T>(
		endpoint: string,
		body?: unknown,
		options?: Omit<ApiRequestOptions, "method" | "body">
	) => api<T>(endpoint, { ...options, method: "PUT", body }),

	patch: <T>(
		endpoint: string,
		body?: unknown,
		options?: Omit<ApiRequestOptions, "method" | "body">
	) => api<T>(endpoint, { ...options, method: "PATCH", body }),

	delete: <T>(endpoint: string, options?: Omit<ApiRequestOptions, "method" | "body">) =>
		api<T>(endpoint, { ...options, method: "DELETE" }),
} as const;
