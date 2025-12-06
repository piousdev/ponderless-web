/**
 * Admin Validation Schemas
 *
 * Zod schemas for admin API endpoints.
 */

import { z } from "zod";
import { PaginationSchema } from "../pagination";
import { type ExerciseType, ExerciseTypeSchema } from "./content";
import { getContentSchemaForType } from "./exercise-content";

// ============================================================================
// Common Schemas
// ============================================================================

export const UUIDSchema = z.string().uuid();

export const SlugSchema = z
	.string()
	.min(1)
	.max(100)
	.regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens");

export const DifficultySchema = z.enum(["easy", "medium", "hard"]);

export const GlossaryTermSchema = z.object({
	term: z.string().min(1).max(100),
	definition: z.string().min(1).max(500),
});

/**
 * Base exercise schema without content validation.
 * Content is validated separately based on exerciseType.
 */
export const CreateExerciseSchemaBase = z.object({
	moduleId: UUIDSchema,
	title: z.string().min(1).max(255),
	slug: SlugSchema,
	description: z.string().optional(),
	instructions: z.string().min(1),
	instructionsShort: z.string().max(500).optional(),
	exerciseType: ExerciseTypeSchema,
	content: z.record(z.string(), z.unknown()),
	level: z.number().int().min(1).max(10).default(1),
	difficultyScore: z.number().int().min(1).max(100).default(50),
	difficulty: DifficultySchema.default("medium"),
	estimatedDurationSeconds: z.number().int().min(30).max(3600).default(120),
	points: z.number().int().min(1).max(100).default(10),
	scoringType: z.string().max(30).default("binary"),
	scoringRubric: z.record(z.string(), z.unknown()).optional(),
	aiEvaluationEnabled: z.boolean().default(false),
	aiEvaluationPrompt: z.string().optional(),
	aiTemplateId: UUIDSchema.nullable().optional(),
	tags: z.array(z.string()).default([]),
	biasTypes: z.array(z.string()).default([]),
	sidebarTips: z.array(z.string().max(300)).max(10).default([]),
	glossaryTerms: z.array(GlossaryTermSchema).max(10).default([]),
	hasExtendedMode: z.boolean().default(false),
	extendedContent: z.record(z.string(), z.unknown()).optional(),
	isIntegrationExercise: z.boolean().default(false),
	requiredModules: z.array(z.string()).default([]),
});

/**
 * Create exercise schema with content validation based on exerciseType.
 * Content is validated using the type-specific schema.
 */
export const CreateExerciseSchema = CreateExerciseSchemaBase.superRefine((data, ctx) => {
	const contentSchema = getContentSchemaForType(data.exerciseType as ExerciseType);
	const result = contentSchema.safeParse(data.content);
	if (!result.success) {
		for (const issue of result.error.issues) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: issue.message,
				path: ["content", ...issue.path],
			});
		}
	}
});

/**
 * Update exercise schema with partial fields.
 * Note: exerciseType is excluded from updates - type cannot be changed after creation.
 */
export const UpdateExerciseSchema = CreateExerciseSchemaBase.omit({ exerciseType: true })
	.partial()
	.extend({
		active: z.boolean().optional(),
	})
	.superRefine((data, ctx) => {
		// Only validate content if both exerciseType context is available and content is being updated
		// For updates, content validation happens in the route handler where we have the existing exerciseType
		// This schema alone cannot validate content without knowing the exercise type
		if (data.content !== undefined) {
			// Content will be validated in the route handler with the existing exercise's type
			// Here we just ensure it's a valid object
			if (typeof data.content !== "object" || data.content === null) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: "Content must be an object",
					path: ["content"],
				});
			}
		}
	});

// ============================================================================
// Module Schemas
// ============================================================================

export const PipelinePhaseSchema = z.enum(["generation", "analysis", "execution"]);

export const CreateModuleSchema = z.object({
	name: z.string().min(1).max(100),
	slug: SlugSchema,
	description: z.string().min(1),
	shortDescription: z.string().max(255).optional(),
	icon: z.string().max(50).optional(),
	color: z
		.string()
		.max(7)
		.regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a valid hex color")
		.optional(),
	pipelinePhase: PipelinePhaseSchema,
	learningObjectives: z.array(z.string()).default([]),
	relatedModules: z
		.array(
			z.object({
				moduleSlug: z.string(),
				boostType: z.enum(["strong", "moderate"]),
				boostAmount: z.number(),
			})
		)
		.default([]),
	estimatedDurationMinutes: z.number().int().min(1).max(120).default(2),
	displayOrder: z.number().int().min(0).default(0),
	requiresSubscription: z.boolean().default(false),
});

export const UpdateModuleSchema = CreateModuleSchema.partial().extend({
	active: z.boolean().optional(),
});

export const ListModulesQuerySchema = PaginationSchema.extend({
	search: z.string().optional(),
	pipelinePhase: PipelinePhaseSchema.optional(),
	active: z
		.string()
		.optional()
		.transform((val) => (val === "true" ? true : val === "false" ? false : undefined)),
	sortBy: z.enum(["displayOrder", "name", "createdAt", "totalExercises"]).default("displayOrder"),
	sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export const ReorderModulesSchema = z.object({
	items: z
		.array(
			z.object({
				id: UUIDSchema,
				displayOrder: z.number().int().min(0),
			})
		)
		.min(1),
});

export const BatchModulesActionSchema = z.enum(["activate", "deactivate", "delete"]);

export const BatchModulesSchema = z.object({
	action: BatchModulesActionSchema,
	ids: z.array(UUIDSchema).min(1).max(100),
});

// ============================================================================
// User Schemas
// ============================================================================

export const UserRoleSchema = z.enum(["super_admin", "admin", "moderator", "premium", "user"]);

export const UserStatusSchema = z.enum(["active", "banned"]);

export const ListUsersQuerySchema = PaginationSchema.extend({
	search: z.string().optional(),
	role: UserRoleSchema.optional(),
	status: UserStatusSchema.optional(),
	emailVerified: z
		.string()
		.optional()
		.transform((val) => (val === "true" ? true : val === "false" ? false : undefined)),
	sortBy: z.enum(["createdAt", "email", "name"]).default("createdAt"),
	sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const SetSubscriptionSchema = z.object({
	planId: UUIDSchema,
	status: z.enum(["active", "canceled", "past_due", "trialing", "paused"]),
	currentPeriodStart: z.string().datetime(),
	currentPeriodEnd: z.string().datetime(),
	reason: z.string().min(1).max(500),
});

export const BanUserSchema = z.object({
	reason: z.string().min(1).max(1000),
	permanent: z.boolean().default(false),
});

export const AdminUpdateUserSchema = z.object({
	name: z.string().min(1).max(255).optional(),
	email: z.string().email().optional(),
	emailVerified: z.boolean().optional(),
});

export const ChangeUserRoleSchema = z.object({
	role: UserRoleSchema,
	reason: z.string().min(1).max(500),
});

// ============================================================================
// Feedback Schemas
// ============================================================================

export const ListExerciseFeedbackQuerySchema = PaginationSchema.extend({
	status: z.enum(["pending", "reviewed", "addressed", "dismissed"]).optional(),
	rating: z
		.string()
		.optional()
		.transform((val) => (val ? Number.parseInt(val, 10) : undefined)),
	exerciseId: UUIDSchema.optional(),
	userId: UUIDSchema.optional(),
	sortBy: z.enum(["createdAt", "rating"]).default("createdAt"),
	sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const UpdateExerciseFeedbackSchema = z.object({
	status: z.enum(["pending", "reviewed", "addressed", "dismissed"]),
	reviewNotes: z.string().max(2000).optional(),
	adminNotes: z.string().max(2000).optional(),
});

export const ListAppFeedbackQuerySchema = PaginationSchema.extend({
	status: z.enum(["new", "in_progress", "resolved", "wont_fix"]).optional(),
	type: z.enum(["bug_report", "feature_request", "general"]).optional(),
	priority: z.enum(["low", "medium", "high", "critical"]).optional(),
	sortBy: z.enum(["createdAt", "priority"]).default("createdAt"),
	sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const UpdateAppFeedbackSchema = z.object({
	status: z.enum(["new", "in_progress", "resolved", "wont_fix"]),
	priority: z.enum(["low", "medium", "high", "critical"]).optional(),
	adminNotes: z.string().max(2000).optional(),
	resolutionNotes: z.string().max(2000).optional(),
});

// ============================================================================
// Feedback Respond Schema (for admin responses to users)
// ============================================================================

export const FeedbackRespondSchema = z.object({
	response: z.string().min(1).max(5000),
	sendEmail: z.boolean().default(false),
});

// ============================================================================
// Feedback Batch Operations Schema
// ============================================================================

export const FeedbackBatchSchema = z.object({
	feedbackType: z.enum(["exercise", "app"]),
	ids: z.array(UUIDSchema).min(1).max(100),
	action: z.enum(["resolve", "dismiss", "mark_reviewed", "delete"]),
});

// ============================================================================
// Feedback Stats Query Schema
// ============================================================================

export const FeedbackStatsQuerySchema = z.object({
	from: z.string().datetime().optional(),
	to: z.string().datetime().optional(),
	groupBy: z.enum(["day", "week", "month"]).default("day"),
});

// ============================================================================
// Analytics Schemas
// ============================================================================

export const AnalyticsQuerySchema = z.object({
	from: z.string().datetime().optional(),
	to: z.string().datetime().optional(),
	granularity: z.enum(["hour", "day", "week", "month"]).default("day"),
});

// ============================================================================
// Batch Job Schemas
// ============================================================================

export const ListBatchJobsQuerySchema = PaginationSchema.extend({
	jobType: z.string().optional(),
	status: z.enum(["running", "completed", "failed"]).optional(),
	sortBy: z.enum(["startedAt", "completedAt"]).default("startedAt"),
	sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const TriggerBatchJobSchema = z.object({
	jobType: z.enum(["daily_adaptation", "streak_update", "summary_compute", "cleanup"]),
	targetUserId: UUIDSchema.optional(),
});

// ============================================================================
// Feature Flag Schemas
// ============================================================================

export const TargetingRulesSchema = z.object({
	percentage: z.number().min(0).max(100).optional(),
	userIds: z.array(z.string()).optional(),
	subscriptionPlans: z.array(z.string()).optional(),
	countries: z.array(z.string()).optional(),
});

export const UpdateFeatureFlagSchema = z.object({
	name: z.string().min(1).max(100).optional(),
	description: z.string().optional(),
	enabled: z.boolean().optional(),
	targetingRules: TargetingRulesSchema.optional(),
	startAt: z.string().datetime().nullable().optional(),
	endAt: z.string().datetime().nullable().optional(),
});

export const CreateFeatureFlagSchema = z.object({
	key: z
		.string()
		.min(1)
		.max(100)
		.regex(/^[a-z0-9_]+$/, "Key must be lowercase alphanumeric with underscores"),
	name: z.string().min(1).max(100),
	description: z.string().optional(),
	enabled: z.boolean().default(false),
	targetingRules: TargetingRulesSchema.optional(),
	startAt: z.string().datetime().optional(),
	endAt: z.string().datetime().optional(),
});

// ============================================================================
// Settings Schemas
// ============================================================================

export const UpdateSettingSchema = z.object({
	value: z.unknown(),
	description: z.string().optional(),
});

export const CreateSettingSchema = z.object({
	key: z
		.string()
		.min(1)
		.max(100)
		.regex(/^[a-z0-9_]+$/, "Key must be lowercase alphanumeric with underscores"),
	value: z.unknown(),
	valueType: z.enum(["string", "number", "boolean", "json"]),
	description: z.string().optional(),
	category: z.string().max(50).default("general"),
	isPublic: z.boolean().default(false),
});

export const BatchSettingsSchema = z.object({
	settings: z
		.array(
			z.object({
				key: z.string().min(1).max(100),
				value: z.unknown(),
			})
		)
		.min(1)
		.max(100),
});

// ============================================================================
// Plans Schemas
// ============================================================================

export const PlanFeaturesSchema = z.object({
	dailyExerciseLimit: z.number().int().positive().nullable(),
	dailyRepetitionLimit: z.number().int().positive().nullable(),
	moduleAccess: z.union([z.array(z.string()), z.literal("all")]),
	extendedModeEnabled: z.boolean(),
	aiCoachEnabled: z.boolean(),
	offlineModeEnabled: z.boolean(),
	progressAnalytics: z.boolean(),
	streakProtection: z.boolean(),
	prioritySupport: z.boolean(),
});

export const CreatePlanSchema = z.object({
	name: z.string().min(1).max(100),
	slug: z
		.string()
		.min(1)
		.max(50)
		.regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
	description: z.string().optional(),
	priceCents: z.number().int().min(0),
	currency: z.string().length(3).default("EUR"),
	interval: z.enum(["monthly", "yearly"]),
	intervalCount: z.number().int().min(1).max(12).default(1),
	trialDays: z.number().int().min(0).max(365).default(0),
	features: PlanFeaturesSchema,
	creemProductId: z.string().max(100).optional(),
	creemPriceId: z.string().max(100).optional(),
	active: z.boolean().default(true),
	displayOrder: z.number().int().min(0).default(0),
	highlighted: z.boolean().default(false),
});

export const UpdatePlanSchema = CreatePlanSchema.partial().omit({ slug: true });

export const ListPlansQuerySchema = PaginationSchema.extend({
	active: z.enum(["true", "false", "all"]).optional(),
	interval: z.enum(["monthly", "yearly"]).optional(),
});

// ============================================================================
// Type Exports
// ============================================================================

export type CreateExercise = z.infer<typeof CreateExerciseSchema>;
export type UpdateExercise = z.infer<typeof UpdateExerciseSchema>;
export type CreateModule = z.infer<typeof CreateModuleSchema>;
export type UpdateModule = z.infer<typeof UpdateModuleSchema>;
export type ListModulesQuery = z.infer<typeof ListModulesQuerySchema>;
export type ReorderModules = z.infer<typeof ReorderModulesSchema>;
export type BatchModules = z.infer<typeof BatchModulesSchema>;
export type BatchModulesAction = z.infer<typeof BatchModulesActionSchema>;
export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;
export type SetSubscription = z.infer<typeof SetSubscriptionSchema>;
export type BanUser = z.infer<typeof BanUserSchema>;
export type ListExerciseFeedbackQuery = z.infer<typeof ListExerciseFeedbackQuerySchema>;
export type UpdateExerciseFeedback = z.infer<typeof UpdateExerciseFeedbackSchema>;
export type ListAppFeedbackQuery = z.infer<typeof ListAppFeedbackQuerySchema>;
export type UpdateAppFeedback = z.infer<typeof UpdateAppFeedbackSchema>;
export type AnalyticsQuery = z.infer<typeof AnalyticsQuerySchema>;
export type ListBatchJobsQuery = z.infer<typeof ListBatchJobsQuerySchema>;
export type TriggerBatchJob = z.infer<typeof TriggerBatchJobSchema>;
export type UpdateFeatureFlag = z.infer<typeof UpdateFeatureFlagSchema>;
export type CreateFeatureFlag = z.infer<typeof CreateFeatureFlagSchema>;
export type UpdateSetting = z.infer<typeof UpdateSettingSchema>;
export type CreateSetting = z.infer<typeof CreateSettingSchema>;
export type BatchSettings = z.infer<typeof BatchSettingsSchema>;
export type PlanFeatures = z.infer<typeof PlanFeaturesSchema>;
export type CreatePlan = z.infer<typeof CreatePlanSchema>;
export type UpdatePlan = z.infer<typeof UpdatePlanSchema>;
export type ListPlansQuery = z.infer<typeof ListPlansQuerySchema>;
