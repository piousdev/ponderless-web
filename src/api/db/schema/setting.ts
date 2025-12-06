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

export const setting = pgTable(
	"setting",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		key: varchar("key", { length: 100 }).notNull().unique(),
		value: jsonb("value").notNull(),
		valueType: varchar("value_type", { length: 20 }).notNull(),

		description: text("description"),
		category: varchar("category", { length: 50 }).default("general").notNull(),

		isPublic: boolean("is_public").default(false).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("setting_key_idx").on(t.key), index("setting_category_idx").on(t.category)]
);
