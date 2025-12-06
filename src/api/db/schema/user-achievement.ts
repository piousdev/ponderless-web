import { index, integer, pgTable, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { achievement } from "./achievement";
import { user } from "./user";

export const userAchievement = pgTable(
	"user_achievement",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		achievementId: uuid("achievement_id")
			.notNull()
			.references(() => achievement.id, { onDelete: "cascade" }),

		// Progressive achievements
		progress: integer("progress").default(0).notNull(),
		progressTarget: integer("progress_target").notNull(),

		// Earned
		earnedAt: timestamp("earned_at", { withTimezone: true }),

		// Notification sent
		notifiedAt: timestamp("notified_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("user_achievement_user_id_idx").on(t.userId),
		index("user_achievement_achievement_id_idx").on(t.achievementId),
		index("user_achievement_earned_at_idx").on(t.earnedAt),
		uniqueIndex("user_achievement_user_achievement_idx").on(t.userId, t.achievementId),
	]
);
