import {
	boolean,
	index,
	integer,
	jsonb,
	pgTable,
	smallint,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

export const plan = pgTable(
	"plan",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Identity
		name: varchar("name", { length: 100 }).notNull(),
		slug: varchar("slug", { length: 50 }).notNull().unique(),
		description: text("description"),

		// Pricing (stored in cents)
		priceCents: integer("price_cents").notNull(),
		currency: varchar("currency", { length: 3 }).default("EUR").notNull(),
		interval: varchar("interval", { length: 20 }).notNull(), // monthly, yearly
		intervalCount: smallint("interval_count").default(1).notNull(),

		// Trial
		trialDays: smallint("trial_days").default(0).notNull(),

		// Features & limits
		features: jsonb("features")
			.$type<{
				dailyExerciseLimit: number | null; // null = unlimited
				dailyRepetitionLimit: number | null;
				moduleAccess: string[] | "all";
				extendedModeEnabled: boolean;
				aiCoachEnabled: boolean;
				offlineModeEnabled: boolean;
				progressAnalytics: boolean;
				streakProtection: boolean;
				prioritySupport: boolean;
			}>()
			.notNull(),

		// Creem integration
		creemProductId: varchar("creem_product_id", { length: 100 }),
		creemPriceId: varchar("creem_price_id", { length: 100 }),

		// Display
		active: boolean("active").default(true).notNull(),
		displayOrder: smallint("display_order").default(0).notNull(),
		highlighted: boolean("highlighted").default(false).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("plan_slug_idx").on(t.slug), index("plan_active_idx").on(t.active)]
);
