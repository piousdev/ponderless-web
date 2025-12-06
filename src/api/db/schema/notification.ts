import { index, jsonb, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { user } from "./user";

export const notification = pgTable(
	"notification",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

		// Content
		type: varchar("type", { length: 50 }).notNull(),
		title: varchar("title", { length: 255 }).notNull(),
		body: text("body").notNull(),

		// Action
		actionUrl: text("action_url"),
		actionLabel: varchar("action_label", { length: 50 }),

		// Data payload
		data: jsonb("data").$type<Record<string, unknown>>(),

		// Status
		readAt: timestamp("read_at", { withTimezone: true }),
		dismissedAt: timestamp("dismissed_at", { withTimezone: true }),

		// Delivery channels
		channels: jsonb("channels")
			.$type<{
				inApp: boolean;
				push: boolean;
				email: boolean;
			}>()
			.default({ inApp: true, push: false, email: false })
			.notNull(),

		// Scheduling
		scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
		sentAt: timestamp("sent_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("notification_user_id_idx").on(t.userId),
		index("notification_type_idx").on(t.type),
		index("notification_read_at_idx").on(t.readAt),
		index("notification_created_at_idx").on(t.createdAt),
	]
);
