import {
	boolean,
	date,
	index,
	integer,
	jsonb,
	pgTable,
	smallint,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";
import { user } from "./user";

export const dailyActivity = pgTable(
	"daily_activity",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		activityDate: date("activity_date").notNull(),

		// Daily limits tracking (for Starter plan)
		uniqueExercisesCompleted: smallint("unique_exercises_completed").default(0).notNull(),
		repetitionsUsed: smallint("repetitions_used").default(0).notNull(),

		// Completed exercises today (for unique count)
		completedExerciseIds: jsonb("completed_exercise_ids").$type<string[]>().default([]),

		// Daily featured exercise
		dailyFeaturedCompleted: boolean("daily_featured_completed").default(false).notNull(),
		dailyFeaturedCompletedAt: timestamp("daily_featured_completed_at", { withTimezone: true }),

		// Streak token earned today
		streakTokenEarned: boolean("streak_token_earned").default(false).notNull(),

		// Total time spent
		totalTimeSeconds: integer("total_time_seconds").default(0).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("daily_activity_user_id_idx").on(t.userId),
		index("daily_activity_date_idx").on(t.activityDate),
		uniqueIndex("daily_activity_user_date_idx").on(t.userId, t.activityDate),
	]
);
