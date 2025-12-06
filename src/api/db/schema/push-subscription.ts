import {
	boolean,
	index,
	jsonb,
	pgTable,
	smallint,
	text,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { user } from "./user";

export const pushSubscription = pgTable(
	"push_subscription",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

		// Web Push subscription
		endpoint: text("endpoint").notNull(),
		keys: jsonb("keys")
			.$type<{
				p256dh: string;
				auth: string;
			}>()
			.notNull(),

		// Device info
		userAgent: text("user_agent"),
		deviceType: varchar("device_type", { length: 30 }),
		deviceName: varchar("device_name", { length: 100 }),

		// Status
		active: boolean("active").default(true).notNull(),
		lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
		failureCount: smallint("failure_count").default(0).notNull(),
		lastFailureReason: text("last_failure_reason"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("push_subscription_user_id_idx").on(t.userId),
		index("push_subscription_active_idx").on(t.active),
		uniqueIndex("push_subscription_endpoint_idx").on(t.endpoint),
	]
);
