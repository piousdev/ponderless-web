import { date, index, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { user } from "./user";

export const streakHistory = pgTable(
	"streak_history",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

		streakLength: integer("streak_length").notNull(),
		startDate: date("start_date").notNull(),
		endDate: date("end_date").notNull(),
		endReason: varchar("end_reason", { length: 30 }).notNull(), // broken, freeze_used, ongoing

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("streak_history_user_id_idx").on(t.userId),
		index("streak_history_streak_length_idx").on(t.streakLength),
	]
);
