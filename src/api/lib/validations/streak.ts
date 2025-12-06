import { z } from "zod";
import { ContentPaginationSchema, DateParamSchema } from "./content";

// ============================================================================
// Common Schemas
// ============================================================================

/**
 * Format query parameter for human-readable responses
 */
export const FormatQuerySchema = z.object({
	format: z.enum(["raw", "human"]).optional().default("raw"),
});

export type FormatQueryInput = z.infer<typeof FormatQuerySchema>;

/**
 * Token transaction type
 */
export const TokenTransactionTypeSchema = z.enum(["earned", "used", "expired", "granted"]);

export type TokenTransactionType = z.infer<typeof TokenTransactionTypeSchema>;

// ============================================================================
// GET /api/streaks Schemas
// ============================================================================

/**
 * GET /api/streaks - Query parameters
 */
export const GetStreakQuerySchema = FormatQuerySchema;

export type GetStreakQueryInput = z.infer<typeof GetStreakQuerySchema>;

// ============================================================================
// POST /api/streaks/freeze Schemas
// ============================================================================

/**
 * POST /api/streaks/freeze - Use a freeze token
 */
export const UseFreezeTokenSchema = z.object({
	reason: z.string().max(255).optional(),
});

export type UseFreezeTokenInput = z.infer<typeof UseFreezeTokenSchema>;

// ============================================================================
// GET /api/streaks/history Schemas
// ============================================================================

/**
 * GET /api/streaks/history - Query parameters
 */
export const StreakHistoryQuerySchema = ContentPaginationSchema.merge(FormatQuerySchema).extend({
	dateFrom: DateParamSchema.optional(),
	dateTo: DateParamSchema.optional(),
});

export type StreakHistoryQueryInput = z.infer<typeof StreakHistoryQuerySchema>;

// ============================================================================
// GET /api/streaks/calendar Schemas
// ============================================================================

/**
 * GET /api/streaks/calendar - Query parameters for heatmap data
 */
export const StreakCalendarQuerySchema = FormatQuerySchema.extend({
	year: z.coerce
		.number()
		.int()
		.min(2020)
		.max(2100)
		.optional()
		.default(() => new Date().getFullYear()),
	month: z.coerce
		.number()
		.int()
		.min(1)
		.max(12)
		.optional()
		.default(() => new Date().getMonth() + 1),
});

export type StreakCalendarQueryInput = z.infer<typeof StreakCalendarQuerySchema>;

// ============================================================================
// GET /api/streaks/tokens Schemas
// ============================================================================

/**
 * GET /api/streaks/tokens - Query parameters
 */
export const GetTokensQuerySchema = FormatQuerySchema;

export type GetTokensQueryInput = z.infer<typeof GetTokensQuerySchema>;

// ============================================================================
// GET /api/streaks/tokens/history Schemas
// ============================================================================

/**
 * GET /api/streaks/tokens/history - Query parameters
 */
export const TokenHistoryQuerySchema = ContentPaginationSchema.merge(FormatQuerySchema).extend({
	type: TokenTransactionTypeSchema.optional(),
	dateFrom: DateParamSchema.optional(),
	dateTo: DateParamSchema.optional(),
});

export type TokenHistoryQueryInput = z.infer<typeof TokenHistoryQuerySchema>;
