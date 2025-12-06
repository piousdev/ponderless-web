import { relations } from "drizzle-orm";
import {
	decimal,
	index,
	integer,
	jsonb,
	pgTable,
	smallint,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { module } from "./module";
import { user } from "./user";

export const moduleProgress = pgTable(
	"module_progress",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => module.id, { onDelete: "cascade" }),

		// Current level (1-10)
		currentLevel: smallint("current_level").default(1).notNull(),
		levelProgress: smallint("level_progress").default(0).notNull(), // 0-100% to next level

		// Exercise counts
		exercisesCompleted: integer("exercises_completed").default(0).notNull(),
		exercisesAvailable: integer("exercises_available").default(0).notNull(),

		// Scoring
		totalScore: integer("total_score").default(0).notNull(),
		maxPossibleScore: integer("max_possible_score").default(0).notNull(),
		averageScorePercentage: decimal("average_score_percentage", { precision: 5, scale: 2 }),

		// Time spent
		totalDurationSeconds: integer("total_duration_seconds").default(0).notNull(),

		// Status
		status: varchar("status", { length: 20 }).default("not_started").notNull(),
		startedAt: timestamp("started_at", { withTimezone: true }),
		lastActivityAt: timestamp("last_activity_at", { withTimezone: true }),

		// Milestones (levels 3, 6, 9, 10)
		milestonesReached: jsonb("milestones_reached")
			.$type<{
				level3?: { reachedAt: string };
				level6?: { reachedAt: string };
				level9?: { reachedAt: string };
				level10?: { reachedAt: string };
			}>()
			.default({}),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("module_progress_user_id_idx").on(t.userId),
		index("module_progress_module_id_idx").on(t.moduleId),
		uniqueIndex("module_progress_user_module_idx").on(t.userId, t.moduleId),
	]
);

export const moduleProgressRelations = relations(moduleProgress, ({ one }) => ({
	user: one(user, {
		fields: [moduleProgress.userId],
		references: [user.id],
	}),
	module: one(module, {
		fields: [moduleProgress.moduleId],
		references: [module.id],
	}),
}));
