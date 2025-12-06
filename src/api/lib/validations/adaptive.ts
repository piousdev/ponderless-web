import { z } from "zod";

// ============================================================================
// Learning Profile Schemas
// ============================================================================

/**
 * Expandable sections for learning profile response.
 * Allows clients to request only the data they need.
 */
export const LearningProfileExpandSchema = z.enum([
	"milestones",
	"personalization",
	"fsrsStats",
	"recentActivity",
]);

export type LearningProfileExpand = z.infer<typeof LearningProfileExpandSchema>;

/**
 * GET /adaptive/learning-profile query parameters
 */
export const LearningProfileQuerySchema = z.object({
	expand: z
		.string()
		.optional()
		.transform((val) => {
			if (!val) return [];
			return val.split(",").filter((s) => {
				const result = LearningProfileExpandSchema.safeParse(s.trim());
				return result.success;
			}) as LearningProfileExpand[];
		}),
});

export type LearningProfileQueryInput = z.infer<typeof LearningProfileQuerySchema>;

// ============================================================================
// Recommendations Schemas
// ============================================================================

/**
 * GET /adaptive/recommendations/exercises query parameters
 */
export const RecommendExercisesQuerySchema = z.object({
	limit: z.coerce.number().int().min(1).max(50).optional().default(10),
	moduleSlug: z.string().min(1).max(50).optional(),
	includeDue: z.coerce.boolean().optional().default(true),
	includeNew: z.coerce.boolean().optional().default(true),
});

export type RecommendExercisesQueryInput = z.infer<typeof RecommendExercisesQuerySchema>;

/**
 * GET /adaptive/recommendations/modules query parameters
 */
export const RecommendModulesQuerySchema = z.object({
	limit: z.coerce.number().int().min(1).max(10).optional().default(5),
});

export type RecommendModulesQueryInput = z.infer<typeof RecommendModulesQuerySchema>;

// ============================================================================
// Response Types
// ============================================================================

/**
 * Confidence level for calculated metrics.
 * Based on amount of data available.
 */
export const ConfidenceLevelSchema = z.enum(["high", "medium", "low"]);
export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;

/**
 * Learning pace categorization (positive framing).
 */
export const LearningPaceSchema = z.enum([
	"accelerated", // Fast learner
	"steady", // Normal pace
	"building_foundation", // Slower but positive framing
]);
export type LearningPace = z.infer<typeof LearningPaceSchema>;

/**
 * Module strength/growth area item.
 */
export const ModuleMetricSchema = z.object({
	moduleId: z.string().uuid(),
	moduleSlug: z.string(),
	moduleName: z.string(),
	score: z.number().min(0).max(100),
	confidence: ConfidenceLevelSchema,
	exerciseCount: z.number().int().min(0),
	trend: z.enum(["improving", "stable", "needs_attention"]).optional(),
});

export type ModuleMetric = z.infer<typeof ModuleMetricSchema>;

/**
 * Upcoming milestone information.
 */
export const MilestoneSchema = z.object({
	type: z.enum(["level", "streak", "completion", "achievement"]),
	name: z.string(),
	description: z.string(),
	progress: z.number().min(0).max(100),
	target: z.number(),
	current: z.number(),
	estimatedDays: z.number().int().optional(),
});

export type Milestone = z.infer<typeof MilestoneSchema>;

/**
 * Exercise recommendation item.
 */
export const ExerciseRecommendationSchema = z.object({
	exerciseId: z.string().uuid(),
	exerciseSlug: z.string(),
	exerciseTitle: z.string(),
	moduleId: z.string().uuid(),
	moduleSlug: z.string(),
	moduleName: z.string(),
	difficulty: z.number().min(1).max(100),
	level: z.number().min(1).max(10),
	reason: z.enum(["due_for_review", "zpd_match", "growth_area", "new_content", "recommended"]),
	priority: z.number().min(1).max(100),
	estimatedDurationSeconds: z.number().int().optional(),
	dueDate: z.date().optional(),
	overdueDays: z.number().int().optional(),
});

export type ExerciseRecommendation = z.infer<typeof ExerciseRecommendationSchema>;

/**
 * Module focus recommendation.
 */
export const ModuleRecommendationSchema = z.object({
	moduleId: z.string().uuid(),
	moduleSlug: z.string(),
	moduleName: z.string(),
	reason: z.enum(["growth_area", "continue_progress", "review_needed", "new_module"]),
	score: z.number().min(0).max(100).optional(),
	exercisesDue: z.number().int().min(0),
	exercisesAvailable: z.number().int().min(0),
	estimatedTimeMinutes: z.number().int().optional(),
	gapAnalysis: z.string().optional(),
});

export type ModuleRecommendation = z.infer<typeof ModuleRecommendationSchema>;
