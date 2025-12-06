/**
 * API Client Types
 *
 * All types are immutable by default (readonly).
 */

/**
 * Standard API success response wrapper
 */
export type ApiResponse<T> = Readonly<{
	success: true;
	data: T;
}>;

/**
 * Standard API error response
 */
export type ApiError = Readonly<{
	success: false;
	error: string;
	code?: string;
	details?: Readonly<Record<string, readonly string[]>>;
}>;

/**
 * API request options extending fetch RequestInit
 */
export type ApiRequestOptions = Readonly<{
	/** HTTP method */
	method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
	/** Request body (will be JSON stringified) */
	body?: unknown;
	/** Additional headers */
	headers?: Readonly<Record<string, string>>;
	/** Query parameters */
	params?: Readonly<Record<string, string | number | boolean | undefined>>;
	/** Request timeout in milliseconds */
	timeout?: number;
}>;

/**
 * Pagination parameters for list endpoints
 */
export type PaginationParams = Readonly<{
	page?: number;
	limit?: number;
}>;

/**
 * Paginated response wrapper
 */
export type PaginatedResponse<T> = Readonly<{
	items: readonly T[];
	pagination: Readonly<{
		page: number;
		limit: number;
		total: number;
		totalPages: number;
	}>;
}>;
