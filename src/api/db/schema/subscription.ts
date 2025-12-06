import { relations } from "drizzle-orm";
import { boolean, index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { subscriptionStatusEnum } from "./enum";
import { invoice } from "./invoice";
import { paymentEvent } from "./payment-event";
import { plan } from "./plan";
import { user } from "./user";

export const subscription = pgTable(
	"subscription",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		planId: uuid("plan_id")
			.notNull()
			.references(() => plan.id),

		// Status
		status: subscriptionStatusEnum("status").notNull(),

		// Creem
		creemSubscriptionId: varchar("creem_subscription_id", { length: 100 }).unique(),
		creemCustomerId: varchar("creem_customer_id", { length: 100 }),

		// Current billing period
		currentPeriodStart: timestamp("current_period_start", { withTimezone: true }).notNull(),
		currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }).notNull(),

		// Trial
		trialStart: timestamp("trial_start", { withTimezone: true }),
		trialEnd: timestamp("trial_end", { withTimezone: true }),

		// Cancellation
		cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
		canceledAt: timestamp("canceled_at", { withTimezone: true }),
		cancellationReason: text("cancellation_reason"),
		cancellationFeedback: text("cancellation_feedback"),

		// Pause (premium feature)
		pausedAt: timestamp("paused_at", { withTimezone: true }),
		resumesAt: timestamp("resumes_at", { withTimezone: true }),

		// Grace period for failed payments
		pastDueAt: timestamp("past_due_at", { withTimezone: true }),
		gracePeriodEndsAt: timestamp("grace_period_ends_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("subscription_user_id_idx").on(t.userId),
		index("subscription_status_idx").on(t.status),
		index("subscription_creem_subscription_id_idx").on(t.creemSubscriptionId),
		index("subscription_current_period_end_idx").on(t.currentPeriodEnd),
		index("subscription_grace_period_ends_at_idx").on(t.gracePeriodEndsAt),
	]
);

export const subscriptionRelations = relations(subscription, ({ one, many }) => ({
	user: one(user, {
		fields: [subscription.userId],
		references: [user.id],
	}),
	plan: one(plan, {
		fields: [subscription.planId],
		references: [plan.id],
	}),
	paymentEvents: many(paymentEvent),
	invoices: many(invoice),
}));
