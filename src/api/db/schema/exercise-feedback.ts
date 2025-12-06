import {
	index,
	jsonb,
	pgTable,
	smallint,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { exercise } from "./exercise";
import { exerciseAttempt } from "./exercise-attempt";
import { user } from "./user";

/**
 * Device information captured with feedback
 */
export interface FeedbackDeviceInfo {
	userAgent?: string;
	platform?: string;
	browser?: string;
	browserVersion?: string;
	os?: string;
	osVersion?: string;
	device?: string;
	screenWidth?: number;
	screenHeight?: number;
}

export const exerciseFeedback = pgTable(
	"exercise_feedback",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		exerciseId: uuid("exercise_id")
			.notNull()
			.references(() => exercise.id, { onDelete: "cascade" }),
		attemptId: uuid("attempt_id").references(() => exerciseAttempt.id, { onDelete: "set null" }),

		// Human-readable reference ID for tracking (e.g., "EF-2024-ABC123")
		referenceId: varchar("reference_id", { length: 20 }).notNull().unique(),

		// Rating
		rating: smallint("rating").notNull(), // 1-5

		// Feedback details
		feedbackType: varchar("feedback_type", { length: 30 }),
		comment: text("comment"),

		// Sentiment analysis (calculated from rating + comment keywords)
		sentimentScore: smallint("sentiment_score"), // -100 to 100

		// Device & context metadata
		deviceInfo: jsonb("device_info").$type<FeedbackDeviceInfo>(),
		appVersion: varchar("app_version", { length: 20 }),
		platform: varchar("platform", { length: 20 }), // web, ios, android

		// Status tracking for admin workflow
		status: varchar("status", { length: 20 }).default("pending").notNull(),
		adminNotes: text("admin_notes"),

		// Review status
		reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
		reviewedBy: uuid("reviewed_by"),
		reviewNotes: text("review_notes"),

		// Soft delete
		deletedAt: timestamp("deleted_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("exercise_feedback_user_id_idx").on(t.userId),
		index("exercise_feedback_exercise_id_idx").on(t.exerciseId),
		index("exercise_feedback_rating_idx").on(t.rating),
		index("exercise_feedback_status_idx").on(t.status),
		index("exercise_feedback_reference_id_idx").on(t.referenceId),
	]
);
