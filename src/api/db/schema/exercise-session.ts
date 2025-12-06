import { relations } from "drizzle-orm";
import { index, integer, jsonb, pgTable, smallint, timestamp, uuid } from "drizzle-orm/pg-core";
import { sessionEntryPointEnum, sessionStatusEnum } from "./enum";
import { module } from "./module";
import { user } from "./user";

/**
 * Exercise session tracks a batch of exercises completed together.
 * Sessions enable:
 * - Linear progression through exercises
 * - Batch review after completion
 * - Session resumption after interruption
 * - Analytics on session-level behavior
 */
export const exerciseSession = pgTable(
	"exercise_session",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

		// Optional module context (null for mixed-module sessions)
		moduleId: uuid("module_id").references(() => module.id, { onDelete: "set null" }),

		// Session metadata
		entryPoint: sessionEntryPointEnum("entry_point").notNull(),
		status: sessionStatusEnum("status").default("in_progress").notNull(),

		// Exercise tracking
		exerciseCount: smallint("exercise_count").notNull(),
		completedCount: smallint("completed_count").default(0).notNull(),
		currentIndex: smallint("current_index").default(0).notNull(),

		// Exercise IDs in order (for resumption)
		exerciseIds: jsonb("exercise_ids").$type<string[]>().notNull(),

		// Timing
		startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
		completedAt: timestamp("completed_at", { withTimezone: true }),
		lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).defaultNow().notNull(),
		totalDurationSeconds: integer("total_duration_seconds"),
		totalPausedSeconds: integer("total_paused_seconds").default(0).notNull(),

		// Aggregate scores (computed on completion)
		totalScore: smallint("total_score"),
		totalPointsEarned: smallint("total_points_earned"),
		totalMaxPoints: smallint("total_max_points"),
		hintsUsedTotal: smallint("hints_used_total").default(0).notNull(),

		// Reference to daily assignment if applicable
		dailyAssignmentId: uuid("daily_assignment_id"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("exercise_session_user_id_idx").on(t.userId),
		index("exercise_session_module_id_idx").on(t.moduleId),
		index("exercise_session_status_idx").on(t.status),
		index("exercise_session_started_at_idx").on(t.startedAt),
		index("exercise_session_user_status_idx").on(t.userId, t.status),
	]
);

export const exerciseSessionRelations = relations(exerciseSession, ({ one }) => ({
	user: one(user, {
		fields: [exerciseSession.userId],
		references: [user.id],
	}),
	module: one(module, {
		fields: [exerciseSession.moduleId],
		references: [module.id],
	}),
	// Note: attempts relation is defined in exercise-attempt.ts to avoid circular imports
}));
