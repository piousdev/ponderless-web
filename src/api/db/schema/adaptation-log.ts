import { index, jsonb, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { module } from "./module";
import { user } from "./user";

export const adaptationLog = pgTable(
	"adaptation_log",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id").references(() => module.id, { onDelete: "set null" }),

		// What changed
		adaptationType: varchar("adaptation_type", { length: 50 }).notNull(),

		// Before/after
		previousValue: jsonb("previous_value"),
		newValue: jsonb("new_value"),

		// Why it changed
		reason: text("reason"),
		triggerSource: varchar("trigger_source", { length: 50 }).notNull(), // daily_batch, assessment, badge, manual

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("adaptation_log_user_id_idx").on(t.userId),
		index("adaptation_log_created_at_idx").on(t.createdAt),
	]
);
