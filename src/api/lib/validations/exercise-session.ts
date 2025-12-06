import { z } from "zod";
import { UUIDSchema } from "./auth";
import { ContentPaginationSchema } from "./content";

// ============================================================================
// Exercise Session Schemas
// ============================================================================

/**
 * Session status enum matching database schema
 */
export const SessionStatusSchema = z.enum(["in_progress", "reviewing", "completed", "abandoned"]);

export type SessionStatus = z.infer<typeof SessionStatusSchema>;

/**
 * Entry point enum matching database schema
 */
export const SessionEntryPointSchema = z.enum([
	"daily_assignment",
	"module_practice",
	"recommended",
	"continue_learning",
]);

export type SessionEntryPoint = z.infer<typeof SessionEntryPointSchema>;

/**
 * POST /exercise-sessions - Create a new exercise session
 */
export const CreateExerciseSessionSchema = z.object({
	exerciseIds: z
		.array(UUIDSchema)
		.min(1, "At least one exercise is required")
		.max(20, "Maximum 20 exercises per session"),
	entryPoint: SessionEntryPointSchema,
	moduleId: UUIDSchema.optional(),
	dailyAssignmentId: UUIDSchema.optional(),
});

export type CreateExerciseSessionInput = z.infer<typeof CreateExerciseSessionSchema>;

/**
 * PATCH /exercise-sessions/:id - Update a session
 */
export const UpdateExerciseSessionSchema = z.object({
	// Progress updates
	currentIndex: z.number().int().min(0).optional(),
	completedCount: z.number().int().min(0).optional(),

	// Status transitions
	status: z.enum(["reviewing", "completed", "abandoned"]).optional(),

	// Timing updates
	totalPausedSeconds: z.number().int().min(0).optional(),

	// Score updates (typically on completion)
	totalScore: z.number().int().min(0).max(100).optional(),
	totalPointsEarned: z.number().int().min(0).optional(),
	totalMaxPoints: z.number().int().min(0).optional(),
	hintsUsedTotal: z.number().int().min(0).optional(),
});

export type UpdateExerciseSessionInput = z.infer<typeof UpdateExerciseSessionSchema>;

/**
 * Session ID path parameter
 */
export const ExerciseSessionIdParamSchema = z.object({
	id: UUIDSchema,
});

export type ExerciseSessionIdParamInput = z.infer<typeof ExerciseSessionIdParamSchema>;

/**
 * GET /exercise-sessions - List sessions query parameters
 */
export const ListExerciseSessionsQuerySchema = ContentPaginationSchema.extend({
	moduleId: UUIDSchema.optional(),
	status: SessionStatusSchema.optional(),
	entryPoint: SessionEntryPointSchema.optional(),
	sort: z.enum(["startedAt", "completedAt", "updatedAt"]).optional().default("startedAt"),
	order: z.enum(["asc", "desc"]).optional().default("desc"),
});

export type ListExerciseSessionsQueryInput = z.infer<typeof ListExerciseSessionsQuerySchema>;

/**
 * GET /exercise-sessions/active - Get active session for resumption
 */
export const GetActiveSessionQuerySchema = z.object({
	moduleId: UUIDSchema.optional(),
	entryPoint: SessionEntryPointSchema.optional(),
});

export type GetActiveSessionQueryInput = z.infer<typeof GetActiveSessionQuerySchema>;
