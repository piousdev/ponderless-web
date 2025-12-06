/**
 * Pagination Utilities
 *
 * Supports both cursor-based and offset-based pagination.
 * Cursor-based is the default and recommended approach for production.
 */

import { z } from "zod";

/**
 * Maximum allowed page size
 */
export const MAX_PAGE_SIZE = 100;

/**
 * Default page size
 */
export const DEFAULT_PAGE_SIZE = 20;

/**
 * Cursor-based pagination query schema
 */
export const CursorPaginationSchema = z.object({
	limit: z
		.string()
		.optional()
		.transform((val) => {
			const num = val ? Number.parseInt(val, 10) : DEFAULT_PAGE_SIZE;
			return Math.min(Math.max(1, num), MAX_PAGE_SIZE);
		}),
	after: z.string().optional(),
	before: z.string().optional(),
});

/**
 * Offset-based pagination query schema
 */
export const OffsetPaginationSchema = z.object({
	limit: z
		.string()
		.optional()
		.transform((val) => {
			const num = val ? Number.parseInt(val, 10) : DEFAULT_PAGE_SIZE;
			return Math.min(Math.max(1, num), MAX_PAGE_SIZE);
		}),
	offset: z
		.string()
		.optional()
		.transform((val) => {
			const num = val ? Number.parseInt(val, 10) : 0;
			return Math.max(0, num);
		}),
	page: z
		.string()
		.optional()
		.transform((val) => (val ? Number.parseInt(val, 10) : undefined)),
});

/**
 * Combined pagination schema supporting both modes
 */
export const PaginationSchema = z.object({
	limit: z
		.string()
		.optional()
		.transform((val) => {
			const num = val ? Number.parseInt(val, 10) : DEFAULT_PAGE_SIZE;
			return Math.min(Math.max(1, num), MAX_PAGE_SIZE);
		}),
	// Cursor-based
	after: z.string().optional(),
	before: z.string().optional(),
	// Offset-based
	offset: z
		.string()
		.optional()
		.transform((val) => (val ? Math.max(0, Number.parseInt(val, 10)) : undefined)),
	page: z
		.string()
		.optional()
		.transform((val) => (val ? Number.parseInt(val, 10) : undefined)),
});

export type PaginationParams = z.infer<typeof PaginationSchema>;

/**
 * Cursor data structure
 */
export interface CursorData {
	id: string;
	createdAt: string;
}

/**
 * Encode cursor data to base64 string
 */
export function encodeCursor(data: CursorData): string {
	return Buffer.from(JSON.stringify(data)).toString("base64url");
}

/**
 * Decode cursor from base64 string
 */
export function decodeCursor(cursor: string): CursorData | null {
	try {
		const decoded = Buffer.from(cursor, "base64url").toString("utf-8");
		const data = JSON.parse(decoded);
		if (data.id && data.createdAt) {
			return data as CursorData;
		}
		return null;
	} catch {
		return null;
	}
}

/**
 * Pagination response metadata
 */
export interface PaginationMeta {
	// Cursor-based
	hasMore: boolean;
	nextCursor?: string;
	prevCursor?: string;

	// Offset-based (optional, only included if using offset)
	total?: number;
	page?: number;
	totalPages?: number;
}

/**
 * Paginated response wrapper
 */
export interface PaginatedResponse<T> {
	data: T[];
	pagination: PaginationMeta;
}

/**
 * Build cursor-based pagination response
 */
export function buildCursorPaginatedResponse<T extends { id: string; createdAt: Date }>(
	data: T[],
	_limit: number,
	hasMore: boolean
): PaginatedResponse<T> {
	const pagination: PaginationMeta = {
		hasMore,
	};

	if (data.length > 0) {
		const lastItem = data[data.length - 1];
		if (lastItem && hasMore) {
			pagination.nextCursor = encodeCursor({
				id: lastItem.id,
				createdAt: lastItem.createdAt.toISOString(),
			});
		}

		const firstItem = data[0];
		if (firstItem) {
			pagination.prevCursor = encodeCursor({
				id: firstItem.id,
				createdAt: firstItem.createdAt.toISOString(),
			});
		}
	}

	return { data, pagination };
}

/**
 * Build offset-based pagination response
 */
export function buildOffsetPaginatedResponse<T>(
	data: T[],
	total: number,
	limit: number,
	offset: number
): PaginatedResponse<T> {
	const page = Math.floor(offset / limit) + 1;
	const totalPages = Math.ceil(total / limit);

	return {
		data,
		pagination: {
			hasMore: offset + data.length < total,
			total,
			page,
			totalPages,
		},
	};
}

/**
 * Calculate offset from page number
 */
export function pageToOffset(page: number | undefined, limit: number): number {
	if (!page || page < 1) return 0;
	return (page - 1) * limit;
}

/**
 * Parse pagination params and determine mode
 */
export function parsePaginationParams(params: PaginationParams): {
	mode: "cursor" | "offset";
	limit: number;
	offset: number;
	cursor: CursorData | null;
	direction: "forward" | "backward";
} {
	const limit = params.limit;

	// If cursor params are present, use cursor mode
	if (params.after || params.before) {
		return {
			mode: "cursor",
			limit,
			offset: 0,
			cursor: params.after
				? decodeCursor(params.after)
				: params.before
					? decodeCursor(params.before)
					: null,
			direction: params.before ? "backward" : "forward",
		};
	}

	// Otherwise use offset mode
	const offset = params.offset ?? pageToOffset(params.page, limit);
	return {
		mode: "offset",
		limit,
		offset,
		cursor: null,
		direction: "forward",
	};
}
