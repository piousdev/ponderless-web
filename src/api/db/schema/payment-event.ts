import {
	index,
	jsonb,
	pgTable,
	smallint,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { webhookProcessingStatusEnum } from "./enum";
import { subscription } from "./subscription";
import { user } from "./user";

export const paymentEvent = pgTable(
	"payment_event",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }),
		subscriptionId: uuid("subscription_id").references(() => subscription.id, {
			onDelete: "set null",
		}),

		// Creem webhook event
		creemEventId: varchar("creem_event_id", { length: 100 }).notNull().unique(),
		eventType: varchar("event_type", { length: 100 }).notNull(),

		// Raw payload (for debugging/reprocessing)
		payload: jsonb("payload").notNull(),

		// Processing status
		processingStatus: webhookProcessingStatusEnum("processing_status").default("pending").notNull(),
		processedAt: timestamp("processed_at", { withTimezone: true }),
		processingError: text("processing_error"),
		retryCount: smallint("retry_count").default(0).notNull(),
		nextRetryAt: timestamp("next_retry_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("payment_event_user_id_idx").on(t.userId),
		index("payment_event_event_type_idx").on(t.eventType),
		index("payment_event_creem_event_id_idx").on(t.creemEventId),
		index("payment_event_created_at_idx").on(t.createdAt),
		index("payment_event_processing_status_idx").on(t.processingStatus),
		index("payment_event_next_retry_at_idx").on(t.nextRetryAt),
	]
);
