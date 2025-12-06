import { z } from "zod";
import { UUIDSchema } from "./auth";
import { ContentPaginationSchema, DateParamSchema } from "./content";

// ============================================================================
// Attempt Schemas
// ============================================================================

/**
 * Completion status for attempts
 */
export const CompletionStatusSchema = z.enum(["in_progress", "completed", "skipped", "abandoned"]);

export type CompletionStatus = z.infer<typeof CompletionStatusSchema>;

/**
 * Response types for different exercise types
 */
export const AttemptResponseSchema = z.object({
	// Multiple choice
	selectedOptionId: z.string().optional(),
	selectedOptionIds: z.array(z.string()).optional(),

	// Open-ended
	text: z.string().optional(),

	// Ranking
	orderedItemIds: z.array(z.string()).optional(),

	// Matching
	matches: z
		.array(
			z.object({
				leftId: z.string(),
				rightId: z.string(),
			})
		)
		.optional(),

	// Timed decision
	decisionMadeAt: z.number().optional(),

	// Meta
	skipped: z.boolean().optional(),
	hintsUsed: z.number().int().min(0).optional(),
	usedExtendedMode: z.boolean().optional(),
});

export type AttemptResponse = z.infer<typeof AttemptResponseSchema>;

/**
 * POST /attempts - Create a new attempt
 */
export const CreateAttemptSchema = z.object({
	exerciseId: UUIDSchema,
	assignmentId: UUIDSchema.optional(),
	deviceType: z.enum(["mobile", "desktop", "tablet"]).optional(),
	platform: z.enum(["ios", "android", "web"]).optional(),
});

export type CreateAttemptInput = z.infer<typeof CreateAttemptSchema>;

/**
 * PATCH /attempts/:id - Update an attempt
 */
export const UpdateAttemptSchema = z.object({
	response: AttemptResponseSchema.optional(),
	status: z.enum(["completed", "skipped", "abandoned"]).optional(),
});

export type UpdateAttemptInput = z.infer<typeof UpdateAttemptSchema>;

/**
 * Attempt ID path parameter
 */
export const AttemptIdParamSchema = z.object({
	id: UUIDSchema,
});

export type AttemptIdParamInput = z.infer<typeof AttemptIdParamSchema>;

/**
 * GET /attempts - List attempts query parameters
 */
export const ListAttemptsQuerySchema = ContentPaginationSchema.extend({
	exerciseId: UUIDSchema.optional(),
	moduleSlug: z.string().min(1).max(50).optional(),
	status: CompletionStatusSchema.optional(),
	dateFrom: DateParamSchema.optional(),
	dateTo: DateParamSchema.optional(),
	sort: z.enum(["createdAt", "completedAt"]).optional().default("createdAt"),
	order: z.enum(["asc", "desc"]).optional().default("desc"),
});

export type ListAttemptsQueryInput = z.infer<typeof ListAttemptsQuerySchema>;

// ============================================================================
// Activity Schemas
// ============================================================================

/**
 * Activity date path parameter
 */
export const ActivityDateParamSchema = z.object({
	date: DateParamSchema,
});

export type ActivityDateParamInput = z.infer<typeof ActivityDateParamSchema>;

/**
 * GET /activity - List activity history query parameters
 */
export const ListActivityQuerySchema = ContentPaginationSchema;

export type ListActivityQueryInput = z.infer<typeof ListActivityQuerySchema>;

// ============================================================================
// Statistics Schemas
// ============================================================================

/**
 * GET /stats/weekly - Weekly stats query (optional week offset)
 */
export const WeeklyStatsQuerySchema = z.object({
	weekOffset: z.coerce.number().int().min(0).max(52).optional().default(0),
});

export type WeeklyStatsQueryInput = z.infer<typeof WeeklyStatsQuerySchema>;

/**
 * GET /stats/monthly - Monthly stats query (optional month offset)
 */
export const MonthlyStatsQuerySchema = z.object({
	monthOffset: z.coerce.number().int().min(0).max(12).optional().default(0),
});

export type MonthlyStatsQueryInput = z.infer<typeof MonthlyStatsQuerySchema>;

// ============================================================================
// Progress History Schemas
// ============================================================================

/**
 * GET /modules/:slug/progress/history - Query parameters
 */
export const ProgressHistoryQuerySchema = z.object({
	days: z.coerce.number().int().min(7).max(90).optional().default(30),
});

export type ProgressHistoryQueryInput = z.infer<typeof ProgressHistoryQuerySchema>;
