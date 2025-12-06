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
import type { FeedbackDeviceInfo } from "./exercise-feedback";
import { user } from "./user";

export const appFeedback = pgTable(
	"app_feedback",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }),

		// Human-readable reference ID for tracking (e.g., "AF-2024-XYZ789")
		referenceId: varchar("reference_id", { length: 20 }).notNull().unique(),

		// Feedback content
		type: varchar("type", { length: 30 }).notNull(), // bug_report, feature_request, general
		subject: varchar("subject", { length: 255 }),
		message: text("message").notNull(),

		// Priority (for bug reports)
		priority: varchar("priority", { length: 20 }), // low, medium, high, critical

		// Context
		page: varchar("page", { length: 255 }),
		userAgent: text("user_agent"),
		screenSize: varchar("screen_size", { length: 20 }),

		// Device & context metadata (structured)
		deviceInfo: jsonb("device_info").$type<FeedbackDeviceInfo>(),
		appVersion: varchar("app_version", { length: 20 }),
		platform: varchar("platform", { length: 20 }), // web, ios, android

		// Sentiment analysis (calculated from message keywords)
		sentimentScore: smallint("sentiment_score"), // -100 to 100

		// Contact (optional for anonymous)
		email: varchar("email", { length: 255 }),

		// IP hash for anonymous rate limiting (SHA-256 hash, not raw IP)
		ipHash: varchar("ip_hash", { length: 64 }),

		// Status
		status: varchar("status", { length: 20 }).default("new").notNull(),
		adminNotes: text("admin_notes"),
		resolvedAt: timestamp("resolved_at", { withTimezone: true }),
		resolvedBy: uuid("resolved_by"),
		resolutionNotes: text("resolution_notes"),

		// Soft delete
		deletedAt: timestamp("deleted_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("app_feedback_user_id_idx").on(t.userId),
		index("app_feedback_type_idx").on(t.type),
		index("app_feedback_status_idx").on(t.status),
		index("app_feedback_priority_idx").on(t.priority),
		index("app_feedback_reference_id_idx").on(t.referenceId),
		index("app_feedback_ip_hash_idx").on(t.ipHash),
	]
);
