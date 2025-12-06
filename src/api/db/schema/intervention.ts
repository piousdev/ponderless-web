import { decimal, index, jsonb, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { interventionStatusEnum, interventionTypeEnum } from "./enum";
import { module } from "./module";
import { user } from "./user";

export const intervention = pgTable(
	"intervention",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id").references(() => module.id, { onDelete: "set null" }),

		// Type and severity
		interventionType: interventionTypeEnum("intervention_type").notNull(),
		severity: varchar("severity", { length: 20 }).notNull(), // low, medium, high

		// Trigger details
		triggerData: jsonb("trigger_data")
			.$type<{
				metric: string;
				value: number;
				threshold: number;
				context?: Record<string, unknown>;
			}>()
			.notNull(),

		// Actions taken
		actionsTaken: jsonb("actions_taken")
			.$type<
				{
					action: string;
					timestamp: string;
					details?: Record<string, unknown>;
				}[]
			>()
			.default([]),

		// Status
		status: interventionStatusEnum("status").default("pending").notNull(),

		// Outcome
		resolvedAt: timestamp("resolved_at", { withTimezone: true }),
		resolutionType: varchar("resolution_type", { length: 50 }), // improved, user_dismissed, timeout
		postInterventionScore: decimal("post_intervention_score", { precision: 5, scale: 2 }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("intervention_user_id_idx").on(t.userId),
		index("intervention_type_idx").on(t.interventionType),
		index("intervention_status_idx").on(t.status),
		index("intervention_created_at_idx").on(t.createdAt),
	]
);
