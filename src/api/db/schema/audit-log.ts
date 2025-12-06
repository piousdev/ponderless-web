import { index, jsonb, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { user } from "./user";

export const auditLog = pgTable(
	"audit_log",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Actor
		userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }),
		actorType: varchar("actor_type", { length: 30 }).notNull(),

		// Action
		action: varchar("action", { length: 100 }).notNull(),
		resourceType: varchar("resource_type", { length: 50 }).notNull(),
		resourceId: uuid("resource_id"),

		// Details
		changes: jsonb("changes").$type<{
			before?: Record<string, unknown>;
			after?: Record<string, unknown>;
		}>(),
		metadata: jsonb("metadata").$type<Record<string, unknown>>(),

		// Context
		ipAddress: varchar("ip_address", { length: 45 }),
		userAgent: text("user_agent"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("audit_log_user_id_idx").on(t.userId),
		index("audit_log_action_idx").on(t.action),
		index("audit_log_resource_idx").on(t.resourceType, t.resourceId),
		index("audit_log_created_at_idx").on(t.createdAt),
	]
);
