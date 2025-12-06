import { z } from "zod";
import { UUIDSchema } from "./auth";

// ============================================================================
// Common Query Schemas
// ============================================================================

/**
 * Pagination query parameters for content routes
 */
export const ContentPaginationSchema = z.object({
	page: z.coerce.number().int().positive().optional().default(1),
	limit: z.coerce.number().int().positive().max(50).optional().default(20),
});

export type ContentPaginationInput = z.infer<typeof ContentPaginationSchema>;

/**
 * Date parameter in YYYY-MM-DD format
 */
export const DateParamSchema = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)")
	.refine(
		(date) => {
			const parsed = new Date(date);
			return !Number.isNaN(parsed.getTime());
		},
		{ message: "Invalid date" }
	);

// ============================================================================
// Module Schemas
// ============================================================================

/**
 * Pipeline phase enum for module filtering
 */
export const PipelinePhaseSchema = z.enum(["generation", "analysis", "execution"]);

export type PipelinePhase = z.infer<typeof PipelinePhaseSchema>;

/**
 * GET /modules - Query parameters
 */
export const ListModulesQuerySchema = ContentPaginationSchema.extend({
	phase: PipelinePhaseSchema.optional(),
});

export type ListModulesQueryInput = z.infer<typeof ListModulesQuerySchema>;

/**
 * Module slug path parameter
 */
export const ModuleSlugParamSchema = z.object({
	slug: z.string().min(1).max(50),
});

export type ModuleSlugParamInput = z.infer<typeof ModuleSlugParamSchema>;

// ============================================================================
// Exercise Schemas
// ============================================================================

/**
 * Exercise type enum
 */
export const ExerciseTypeSchema = z.enum([
	"multiple_choice",
	"open_ended",
	"scenario",
	"ranking",
	"matching",
	"reflection",
	"timed_decision",
	"guided_analysis",
	"causal_analysis",
]);

export type ExerciseType = z.infer<typeof ExerciseTypeSchema>;

/**
 * Difficulty enum
 */
export const DifficultySchema = z.enum(["easy", "medium", "hard"]);

export type Difficulty = z.infer<typeof DifficultySchema>;

/**
 * GET /exercises - Query parameters
 */
export const ListExercisesQuerySchema = ContentPaginationSchema.extend({
	moduleId: UUIDSchema.optional(),
	moduleSlug: z.string().min(1).max(50).optional(),
	level: z.coerce.number().int().min(1).max(10).optional(),
	difficulty: DifficultySchema.optional(),
	type: ExerciseTypeSchema.optional(),
	includeProgress: z
		.string()
		.transform((v) => v === "true")
		.optional(),
});

export type ListExercisesQueryInput = z.infer<typeof ListExercisesQuerySchema>;

/**
 * Exercise ID path parameter
 */
export const ExerciseIdParamSchema = z.object({
	id: UUIDSchema,
});

export type ExerciseIdParamInput = z.infer<typeof ExerciseIdParamSchema>;

// ============================================================================
// Daily Assignment Schemas
// ============================================================================

/**
 * Assignment type enum
 */
export const AssignmentTypeSchema = z.enum([
	"daily_featured",
	"practice",
	"bonus",
	"makeup",
	"recommended",
	"integration",
]);

export type AssignmentType = z.infer<typeof AssignmentTypeSchema>;

/**
 * Assignment status enum
 */
export const AssignmentStatusSchema = z.enum(["pending", "completed", "skipped", "expired"]);

export type AssignmentStatus = z.infer<typeof AssignmentStatusSchema>;

/**
 * GET /daily/history - Query parameters
 */
export const DailyHistoryQuerySchema = ContentPaginationSchema.extend({
	status: AssignmentStatusSchema.optional(),
});

export type DailyHistoryQueryInput = z.infer<typeof DailyHistoryQuerySchema>;

/**
 * GET /daily/history/:date - Path parameter
 */
export const DailyDateParamSchema = z.object({
	date: DateParamSchema,
});

export type DailyDateParamInput = z.infer<typeof DailyDateParamSchema>;

/**
 * POST /daily/:id/skip - Path parameter
 */
export const DailyIdParamSchema = z.object({
	id: UUIDSchema,
});

export type DailyIdParamInput = z.infer<typeof DailyIdParamSchema>;

// ============================================================================
// Integration Exercise Schemas
// ============================================================================

/**
 * GET /integration/week/:date - Path parameter
 * Date should be the start of the week (Sunday)
 */
export const IntegrationWeekParamSchema = z.object({
	date: DateParamSchema,
});

export type IntegrationWeekParamInput = z.infer<typeof IntegrationWeekParamSchema>;
