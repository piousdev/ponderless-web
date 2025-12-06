import { z } from "zod";
import { UUIDSchema } from "./auth";
import { ContentPaginationSchema } from "./content";

// ============================================================================
// Assessment Type Schemas
// ============================================================================

/**
 * Assessment status enum
 */
export const AssessmentStatusSchema = z.enum(["in_progress", "completed", "abandoned"]);

export type AssessmentStatus = z.infer<typeof AssessmentStatusSchema>;

/**
 * GET /assessments/types - Query parameters
 */
export const ListAssessmentTypesQuerySchema = ContentPaginationSchema.extend({
	active: z
		.string()
		.transform((v) => v === "true")
		.optional(),
});

export type ListAssessmentTypesQueryInput = z.infer<typeof ListAssessmentTypesQuerySchema>;

/**
 * Assessment type slug path parameter
 */
export const AssessmentTypeSlugParamSchema = z.object({
	slug: z.string().min(1).max(50),
});

export type AssessmentTypeSlugParamInput = z.infer<typeof AssessmentTypeSlugParamSchema>;

// ============================================================================
// Assessment Attempt Schemas
// ============================================================================

/**
 * Assessment ID path parameter
 */
export const AssessmentIdParamSchema = z.object({
	id: UUIDSchema,
});

export type AssessmentIdParamInput = z.infer<typeof AssessmentIdParamSchema>;

/**
 * POST /assessments/start - Start a new assessment
 */
export const StartAssessmentSchema = z.object({
	assessmentTypeId: UUIDSchema,
});

export type StartAssessmentInput = z.infer<typeof StartAssessmentSchema>;

/**
 * Individual question response
 */
export const QuestionResponseSchema = z.object({
	questionId: UUIDSchema,
	response: z.unknown(), // Can be number (likert), string (open_ended), etc.
	timeSpentSeconds: z.number().int().min(0).optional(),
});

export type QuestionResponse = z.infer<typeof QuestionResponseSchema>;

/**
 * PATCH /assessments/:id - Save progress (partial responses)
 */
export const SaveProgressSchema = z.object({
	responses: z.array(QuestionResponseSchema).min(1),
});

export type SaveProgressInput = z.infer<typeof SaveProgressSchema>;

/**
 * POST /assessments/:id/complete - Submit completed assessment
 */
export const CompleteAssessmentSchema = z.object({
	responses: z.array(QuestionResponseSchema).optional(), // Optional additional responses
});

export type CompleteAssessmentInput = z.infer<typeof CompleteAssessmentSchema>;

// ============================================================================
// Assessment History Schemas
// ============================================================================

/**
 * GET /assessments/history - Query parameters
 */
export const AssessmentHistoryQuerySchema = ContentPaginationSchema.extend({
	assessmentTypeId: UUIDSchema.optional(),
	status: AssessmentStatusSchema.optional(),
});

export type AssessmentHistoryQueryInput = z.infer<typeof AssessmentHistoryQuerySchema>;

/**
 * GET /assessments/next - Query parameters
 */
export const NextAssessmentQuerySchema = z.object({
	assessmentTypeId: UUIDSchema.optional(),
});

export type NextAssessmentQueryInput = z.infer<typeof NextAssessmentQuerySchema>;
