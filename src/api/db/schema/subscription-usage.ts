import { relations } from "drizzle-orm";
import { date, index, integer, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { subscription } from "./subscription";

/**
 * Tracks daily usage for subscription limit enforcement.
 * One record per subscription per day.
 */
export const subscriptionUsage = pgTable(
	"subscription_usage",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		subscriptionId: uuid("subscription_id")
			.notNull()
			.references(() => subscription.id, { onDelete: "cascade" }),

		// The date this usage record is for (YYYY-MM-DD)
		usageDate: date("usage_date").notNull(),

		// Usage counters
		exerciseCount: integer("exercise_count").default(0).notNull(),
		repetitionCount: integer("repetition_count").default(0).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("subscription_usage_subscription_id_idx").on(t.subscriptionId),
		index("subscription_usage_date_idx").on(t.usageDate),
		// Composite unique index: one record per subscription per day
		index("subscription_usage_subscription_date_idx").on(t.subscriptionId, t.usageDate),
	]
);

export const subscriptionUsageRelations = relations(subscriptionUsage, ({ one }) => ({
	subscription: one(subscription, {
		fields: [subscriptionUsage.subscriptionId],
		references: [subscription.id],
	}),
}));
