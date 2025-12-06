import { date, index, integer, pgTable, smallint, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./user";

export const streak = pgTable(
	"streak",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" })
			.unique(),

		// Current streak
		currentStreak: integer("current_streak").default(0).notNull(),
		streakStartDate: date("streak_start_date"),
		lastCompletedDate: date("last_completed_date"),

		// Records
		longestStreak: integer("longest_streak").default(0).notNull(),
		longestStreakStartDate: date("longest_streak_start_date"),
		longestStreakEndDate: date("longest_streak_end_date"),

		// Streak freeze tokens
		freezeTokensAvailable: smallint("freeze_tokens_available").default(0).notNull(),
		freezeTokensEarnedTotal: integer("freeze_tokens_earned_total").default(0).notNull(),
		freezeTokensUsedTotal: integer("freeze_tokens_used_total").default(0).notNull(),
		lastFreezeUsedAt: timestamp("last_freeze_used_at", { withTimezone: true }),

		// Grace day tracking
		graceDaysRemaining: smallint("grace_days_remaining").default(1).notNull(),
		graceDayUsedAt: timestamp("grace_day_used_at", { withTimezone: true }),

		// Stats
		totalDaysCompleted: integer("total_days_completed").default(0).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("streak_user_id_idx").on(t.userId),
		index("streak_current_streak_idx").on(t.currentStreak),
	]
);
