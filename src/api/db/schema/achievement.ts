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
import { module } from "./module";

export const achievement = pgTable(
	"achievement",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Identity
		name: varchar("name", { length: 100 }).notNull(),
		slug: varchar("slug", { length: 50 }).notNull().unique(),
		description: text("description").notNull(),

		// Visual
		icon: varchar("icon", { length: 50 }),
		badgeImageUrl: text("badge_image_url"),

		// Category
		category: varchar("category", { length: 50 }).notNull(), // streak, completion, score, exploration, milestone, special

		// Criteria
		criteriaType: varchar("criteria_type", { length: 50 }).notNull(),
		criteriaValue: integer("criteria_value").notNull(),
		criteriaMetadata: jsonb("criteria_metadata").$type<{
			moduleId?: string;
			moduleSlug?: string;
			exerciseType?: string;
			scorePercentage?: number;
			level?: number;
		}>(),

		// Module-specific milestone badges
		moduleId: uuid("module_id").references(() => module.id, { onDelete: "set null" }),
		isMilestoneBadge: boolean("is_milestone_badge").default(false).notNull(),
		milestoneLevel: smallint("milestone_level"), // 3, 6, 9, or 10

		// Rewards
		points: integer("points").default(0).notNull(),
		freezeTokenReward: smallint("freeze_token_reward").default(0).notNull(),

		// Display
		active: boolean("active").default(true).notNull(),
		secret: boolean("secret").default(false).notNull(),
		displayOrder: smallint("display_order").default(0).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("achievement_slug_idx").on(t.slug),
		index("achievement_category_idx").on(t.category),
		index("achievement_module_id_idx").on(t.moduleId),
	]
);
