import {
	boolean,
	index,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

export const featureFlag = pgTable(
	"feature_flag",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		key: varchar("key", { length: 100 }).notNull().unique(),
		name: varchar("name", { length: 100 }).notNull(),
		description: text("description"),

		enabled: boolean("enabled").default(false).notNull(),

		// Targeting
		targetingRules: jsonb("targeting_rules").$type<{
			percentage?: number;
			userIds?: string[];
			subscriptionPlans?: string[];
			countries?: string[];
		}>(),

		startAt: timestamp("start_at", { withTimezone: true }),
		endAt: timestamp("end_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("feature_flag_key_idx").on(t.key), index("feature_flag_enabled_idx").on(t.enabled)]
);
