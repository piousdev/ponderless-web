import { relations } from "drizzle-orm";
import {
	boolean,
	decimal,
	index,
	integer,
	jsonb,
	pgTable,
	smallint,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";
import { module } from "./module";
import { user } from "./user";

export const adaptiveProfile = pgTable(
	"adaptive_profile",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => module.id, { onDelete: "cascade" }),

		// Weighted score (recent performance weighted more heavily)
		weightedScore: decimal("weighted_score", { precision: 5, scale: 2 }),

		// Performance velocity (rate of improvement)
		performanceVelocity: decimal("performance_velocity", { precision: 6, scale: 4 }),

		// Consistency (low variance = high consistency)
		consistencyScore: decimal("consistency_score", { precision: 5, scale: 2 }),

		// Difficulty preference (detected, not user-selected)
		detectedDifficultyPreference: smallint("detected_difficulty_preference"), // 1-100

		// Recommended difficulty for next exercise
		recommendedDifficulty: smallint("recommended_difficulty"), // 1-100

		// Status flags
		needsSupport: boolean("needs_support").default(false).notNull(),
		isExcelling: boolean("is_excelling").default(false).notNull(),
		isPlateaued: boolean("is_plateaued").default(false).notNull(),

		// Cross-module boost (from related modules)
		crossModuleBoost: smallint("cross_module_boost").default(0).notNull(),

		// What triggered last adaptation
		lastAdaptationTriggers: jsonb("last_adaptation_triggers")
			.$type<
				{
					trigger: string;
					value: number;
					action: string;
					timestamp: string;
				}[]
			>()
			.default([]),

		// Minimum data flags
		hasMinimumData: boolean("has_minimum_data").default(false).notNull(),
		exerciseCount: integer("exercise_count").default(0).notNull(),

		lastComputedAt: timestamp("last_computed_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("adaptive_profile_user_id_idx").on(t.userId),
		index("adaptive_profile_module_id_idx").on(t.moduleId),
		index("adaptive_profile_needs_support_idx").on(t.needsSupport),
		uniqueIndex("adaptive_profile_user_module_idx").on(t.userId, t.moduleId),
	]
);

export const adaptiveProfileRelations = relations(adaptiveProfile, ({ one }) => ({
	user: one(user, {
		fields: [adaptiveProfile.userId],
		references: [user.id],
	}),
	module: one(module, {
		fields: [adaptiveProfile.moduleId],
		references: [module.id],
	}),
}));
