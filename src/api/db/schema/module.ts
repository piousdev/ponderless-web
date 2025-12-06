import { relations } from "drizzle-orm";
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
import { achievement } from "./achievement";
import { adaptiveProfile } from "./adaptive-profile";
import { exercise } from "./exercise";
import { moduleProgress } from "./module-progress";
import { performanceSummary } from "./performance-summary";

export const module = pgTable(
	"module",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Identity
		name: varchar("name", { length: 100 }).notNull(),
		slug: varchar("slug", { length: 50 }).notNull().unique(),
		description: text("description").notNull(),
		shortDescription: varchar("short_description", { length: 255 }),

		// Visual
		icon: varchar("icon", { length: 50 }),
		color: varchar("color", { length: 7 }),

		// Categorization (from taxonomy)
		pipelinePhase: varchar("pipeline_phase", { length: 30 }).notNull(), // generation, analysis, execution

		// Learning objectives
		learningObjectives: jsonb("learning_objectives").$type<string[]>().default([]),

		// Stats (for cross-module effects)
		relatedModules: jsonb("related_modules")
			.$type<
				{
					moduleSlug: string;
					boostType: "strong" | "moderate";
					boostAmount: number;
				}[]
			>()
			.default([]),

		// Metrics
		estimatedDurationMinutes: smallint("estimated_duration_minutes").default(2).notNull(),
		totalExercises: integer("total_exercises").default(0).notNull(),

		// Display
		displayOrder: smallint("display_order").default(0).notNull(),
		active: boolean("active").default(true).notNull(),
		requiresSubscription: boolean("requires_subscription").default(false).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("module_slug_idx").on(t.slug),
		index("module_active_idx").on(t.active),
		index("module_pipeline_phase_idx").on(t.pipelinePhase),
	]
);

export const moduleRelations = relations(module, ({ many }) => ({
	exercises: many(exercise),
	progress: many(moduleProgress),
	adaptiveProfiles: many(adaptiveProfile),
	performanceSummaries: many(performanceSummary),
	achievements: many(achievement),
}));
