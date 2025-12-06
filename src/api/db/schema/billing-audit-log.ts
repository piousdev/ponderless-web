import { relations } from "drizzle-orm";
import { index, jsonb, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { user } from "./user";

/**
 * Audit log for billing-related actions.
 * Used for compliance, debugging, and dispute resolution.
 */
export const billingAuditLog = pgTable(
	"billing_audit_log",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }),

		// Action type
		action: varchar("action", { length: 100 }).notNull(),

		// Action details (flexible JSON)
		details: jsonb("details").$type<{
			planId?: string;
			planSlug?: string;
			subscriptionId?: string;
			invoiceId?: string;
			amount?: number;
			currency?: string;
			reason?: string;
			previousStatus?: string;
			newStatus?: string;
			prorationBehavior?: string;
			[key: string]: unknown;
		}>(),

		// Request context
		ipAddress: varchar("ip_address", { length: 45 }), // IPv6 max length
		userAgent: text("user_agent"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("billing_audit_log_user_id_idx").on(t.userId),
		index("billing_audit_log_action_idx").on(t.action),
		index("billing_audit_log_created_at_idx").on(t.createdAt),
	]
);

export const billingAuditLogRelations = relations(billingAuditLog, ({ one }) => ({
	user: one(user, {
		fields: [billingAuditLog.userId],
		references: [user.id],
	}),
}));

/**
 * Valid billing audit actions.
 */
export const BillingAuditActions = {
	CHECKOUT_CREATED: "checkout_created",
	CHECKOUT_COMPLETED: "checkout_completed",
	SUBSCRIPTION_CREATED: "subscription_created",
	SUBSCRIPTION_ACTIVATED: "subscription_activated",
	SUBSCRIPTION_CANCELED: "subscription_canceled",
	SUBSCRIPTION_PAUSED: "subscription_paused",
	SUBSCRIPTION_RESUMED: "subscription_resumed",
	SUBSCRIPTION_EXPIRED: "subscription_expired",
	PLAN_CHANGED: "plan_changed",
	PAYMENT_SUCCEEDED: "payment_succeeded",
	PAYMENT_FAILED: "payment_failed",
	INVOICE_CREATED: "invoice_created",
	REFUND_CREATED: "refund_created",
	DISPUTE_CREATED: "dispute_created",
	PORTAL_ACCESSED: "portal_accessed",
	GRACE_PERIOD_STARTED: "grace_period_started",
	GRACE_PERIOD_ENDED: "grace_period_ended",
} as const;

export type BillingAuditAction = (typeof BillingAuditActions)[keyof typeof BillingAuditActions];
