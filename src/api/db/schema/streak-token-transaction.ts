import { index, integer, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { achievement } from "./achievement";
import { user } from "./user";

/**
 * Tracks all freeze token transactions (earning, using, expiring, granted).
 * Enables historical tracking for GET /api/streaks/tokens/history.
 */
export const streakTokenTransaction = pgTable(
	"streak_token_transaction",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

		/** Transaction type: earned (from achievement), used (freeze), expired, granted (admin) */
		type: varchar("type", { length: 20 }).notNull(), // earned, used, expired, granted

		/** Amount changed: positive for earned/granted, negative for used/expired */
		amount: integer("amount").notNull(),

		/** Human-readable reason for the transaction */
		reason: varchar("reason", { length: 255 }).notNull(),

		/** If earned from an achievement, link to the achievement */
		relatedAchievementId: uuid("related_achievement_id").references(() => achievement.id, {
			onDelete: "set null",
		}),

		/** Balance after this transaction (for quick lookups) */
		balanceAfter: integer("balance_after").notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("streak_token_transaction_user_id_idx").on(t.userId),
		index("streak_token_transaction_type_idx").on(t.type),
		index("streak_token_transaction_created_at_idx").on(t.createdAt),
	]
);
