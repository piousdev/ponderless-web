import { z } from "zod";
import { UUIDSchema } from "./auth";
import { ContentPaginationSchema } from "./content";

// ============================================================================
// Enums
// ============================================================================

/**
 * Exercise feedback type categories
 */
export const ExerciseFeedbackTypeSchema = z.enum([
	"too_easy",
	"too_hard",
	"confusing",
	"helpful",
	"buggy",
	"incorrect_answer",
	"poor_explanation",
	"other",
]);

export type ExerciseFeedbackType = z.infer<typeof ExerciseFeedbackTypeSchema>;

/**
 * App feedback type categories
 */
export const AppFeedbackTypeSchema = z.enum(["bug_report", "feature_request", "general"]);

export type AppFeedbackType = z.infer<typeof AppFeedbackTypeSchema>;

/**
 * Priority levels for bug reports
 */
export const FeedbackPrioritySchema = z.enum(["low", "medium", "high", "critical"]);

export type FeedbackPriority = z.infer<typeof FeedbackPrioritySchema>;

/**
 * Feedback status for admin workflow
 */
export const FeedbackStatusSchema = z.enum(["pending", "reviewed", "addressed", "dismissed"]);

export type FeedbackStatus = z.infer<typeof FeedbackStatusSchema>;

/**
 * Platform types
 */
export const PlatformSchema = z.enum(["web", "ios", "android"]);

export type Platform = z.infer<typeof PlatformSchema>;

// ============================================================================
// Common Schemas
// ============================================================================

/**
 * Rating schema (1-5)
 */
export const RatingSchema = z.coerce
	.number()
	.int()
	.min(1, "Rating must be at least 1")
	.max(5, "Rating must be at most 5");

/**
 * Comment schema with length validation
 */
export const CommentSchema = z
	.string()
	.min(10, "Comment must be at least 10 characters")
	.max(2000, "Comment must be at most 2000 characters")
	.optional();

/**
 * Message schema with length validation (required)
 */
export const MessageSchema = z
	.string()
	.min(10, "Message must be at least 10 characters")
	.max(2000, "Message must be at most 2000 characters");

/**
 * Subject schema
 */
export const SubjectSchema = z
	.string()
	.max(200, "Subject must be at most 200 characters")
	.optional();

/**
 * Device info schema for metadata capture
 */
export const DeviceInfoSchema = z
	.object({
		screenWidth: z.number().int().positive().optional(),
		screenHeight: z.number().int().positive().optional(),
	})
	.optional();

// ============================================================================
// Exercise Feedback Schemas
// ============================================================================

/**
 * POST /feedback/exercise - Create exercise feedback
 */
export const CreateExerciseFeedbackSchema = z.object({
	exerciseId: UUIDSchema,
	attemptId: UUIDSchema.optional(),
	rating: RatingSchema,
	feedbackType: ExerciseFeedbackTypeSchema.optional(),
	comment: CommentSchema,
	// Optional device info from client
	appVersion: z.string().max(20).optional(),
	platform: PlatformSchema.optional(),
	deviceInfo: DeviceInfoSchema,
});

export type CreateExerciseFeedbackInput = z.infer<typeof CreateExerciseFeedbackSchema>;

/**
 * GET /feedback/exercise - Query parameters
 */
export const ListExerciseFeedbackQuerySchema = ContentPaginationSchema.extend({
	exerciseId: UUIDSchema.optional(),
	rating: z.coerce.number().int().min(1).max(5).optional(),
	feedbackType: ExerciseFeedbackTypeSchema.optional(),
});

export type ListExerciseFeedbackQueryInput = z.infer<typeof ListExerciseFeedbackQuerySchema>;

// ============================================================================
// App Feedback Schemas
// ============================================================================

/**
 * POST /feedback/app - Create app feedback
 */
export const CreateAppFeedbackSchema = z
	.object({
		type: AppFeedbackTypeSchema,
		subject: SubjectSchema,
		message: MessageSchema,
		page: z.string().max(255).optional(),
		email: z.string().email("Invalid email address").max(255).optional(),
		priority: FeedbackPrioritySchema.optional(),
		// Optional device info from client
		appVersion: z.string().max(20).optional(),
		platform: PlatformSchema.optional(),
		deviceInfo: DeviceInfoSchema,
		screenSize: z.string().max(20).optional(),
	})
	.refine(
		(data) => {
			// Priority is only allowed for bug reports
			if (data.priority && data.type !== "bug_report") {
				return false;
			}
			return true;
		},
		{
			message: "Priority can only be set for bug reports",
			path: ["priority"],
		}
	);

export type CreateAppFeedbackInput = z.infer<typeof CreateAppFeedbackSchema>;

/**
 * GET /feedback/app - Query parameters
 */
export const ListAppFeedbackQuerySchema = ContentPaginationSchema.extend({
	type: AppFeedbackTypeSchema.optional(),
	status: FeedbackStatusSchema.optional(),
});

export type ListAppFeedbackQueryInput = z.infer<typeof ListAppFeedbackQuerySchema>;
