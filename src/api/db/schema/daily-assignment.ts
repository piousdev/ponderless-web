import {
	date,
	index,
	pgTable,
	smallint,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { assignmentTypeEnum } from "./enum";
import { exercise } from "./exercise";
import { module } from "./module";
import { user } from "./user";

export const dailyAssignment = pgTable(
	"daily_assignment",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		exerciseId: uuid("exercise_id")
			.notNull()
			.references(() => exercise.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => module.id, { onDelete: "cascade" }),

		// Assignment details
		assignedDate: date("assigned_date").notNull(),
		assignmentType: assignmentTypeEnum("assignment_type").default("daily_featured").notNull(),

		// Status
		status: varchar("status", { length: 20 }).default("pending").notNull(), // pending, completed, skipped, expired
		completedAt: timestamp("completed_at", { withTimezone: true }),

		// Best score (highest score from all attempts)
		bestScore: smallint("best_score"),
		totalAttempts: smallint("total_attempts").default(0).notNull(),

		// Expiry
		expiresAt: timestamp("expires_at", { withTimezone: true }),

		// For makeup/catchup assignments
		originalDate: date("original_date"),

		// Notification tracking
		reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("daily_assignment_user_id_idx").on(t.userId),
		index("daily_assignment_assigned_date_idx").on(t.assignedDate),
		index("daily_assignment_user_date_idx").on(t.userId, t.assignedDate),
		index("daily_assignment_status_idx").on(t.status),
		uniqueIndex("daily_assignment_user_date_type_idx").on(
			t.userId,
			t.assignedDate,
			t.assignmentType
		),
	]
);
