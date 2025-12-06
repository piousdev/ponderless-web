import {
	date,
	decimal,
	index,
	integer,
	jsonb,
	pgTable,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { module } from "./module";
import { user } from "./user";

export const performanceSummary = pgTable(
	"performance_summary",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => module.id, { onDelete: "cascade" }),

		// Time window
		summaryDate: date("summary_date").notNull(),
		timeWindow: varchar("time_window", { length: 20 }).notNull(), // last_7_days, last_30_days, all_time

		// Performance metrics
		totalExercises: integer("total_exercises").default(0).notNull(),
		avgScore: decimal("avg_score", { precision: 5, scale: 2 }),
		medianScore: decimal("median_score", { precision: 5, scale: 2 }),
		scoreStdDeviation: decimal("score_std_deviation", { precision: 5, scale: 2 }),

		// Timing
		avgTimeSeconds: integer("avg_time_seconds"),

		// Trend (calculated via linear regression)
		scoreTrend: varchar("score_trend", { length: 20 }), // improving, stable, declining
		trendSlope: decimal("trend_slope", { precision: 6, scale: 4 }),
		trendConfidence: decimal("trend_confidence", { precision: 4, scale: 3 }), // R² value

		// Question type analysis
		strongQuestionTypes: jsonb("strong_question_types").$type<string[]>().default([]),
		weakQuestionTypes: jsonb("weak_question_types").$type<string[]>().default([]),

		// Bias-specific (for Bias Recognition module)
		strongBiasTypes: jsonb("strong_bias_types").$type<string[]>().default([]),
		weakBiasTypes: jsonb("weak_bias_types").$type<string[]>().default([]),

		computedAt: timestamp("computed_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("performance_summary_user_id_idx").on(t.userId),
		index("performance_summary_module_id_idx").on(t.moduleId),
		index("performance_summary_summary_date_idx").on(t.summaryDate),
		uniqueIndex("performance_summary_unique_idx").on(
			t.userId,
			t.moduleId,
			t.summaryDate,
			t.timeWindow
		),
	]
);
