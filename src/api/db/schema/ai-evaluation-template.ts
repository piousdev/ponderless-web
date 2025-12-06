import { relations, sql } from "drizzle-orm";
import {
	boolean,
	index,
	integer,
	jsonb,
	numeric,
	pgTable,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { exerciseTypeEnum } from "./enum";
import { exercise } from "./exercise";

/**
 * AI Evaluation Templates table.
 *
 * Stores reusable AI configuration templates that can be linked to exercises.
 * Templates include system prompts, model parameters, and exercise-type-specific
 * configurations for AI-powered evaluation.
 *
 * @see /openspec/changes/add-exercise-builder/design.md for schema design decisions
 */
export const aiEvaluationTemplate = pgTable(
	"ai_evaluation_template",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Identity
		name: varchar("name", { length: 100 }).notNull(),
		description: text("description"),
		/** NULL = generic, applies to any exercise type */
		exerciseType: exerciseTypeEnum("exercise_type"),

		// Question Generation (for multi-step exercises like causal_analysis)
		questionSystemPrompt: text("question_system_prompt"),
		/** Variables: {{problem}}, {{previous_steps}}, {{step_number}}, {{max_steps}} */
		questionUserPromptTemplate: text("question_user_prompt_template"),

		// Evaluation/Summary
		evaluationSystemPrompt: text("evaluation_system_prompt"),
		summarySystemPrompt: text("summary_system_prompt"),

		// Model Configuration
		model: varchar("model", { length: 50 }).default("gpt-4o-mini").notNull(),
		/** Temperature 0.0-1.0, stored as numeric for precision */
		temperature: numeric("temperature", { precision: 3, scale: 2 }).default("0.3").notNull(),
		maxTokensQuestion: integer("max_tokens_question").default(500).notNull(),
		maxTokensEvaluation: integer("max_tokens_evaluation").default(1000).notNull(),

		// Answer Classification Config (for adaptive exercises)
		classificationRules: jsonb("classification_rules").$type<{
			/** Enabled answer classifications */
			enabledClassifications?: Array<
				"brief" | "detailed" | "uncertain" | "human_error" | "systemic" | "assumption_based"
			>;
			/** Confidence thresholds for decisions */
			confidenceThresholds?: {
				/** Threshold for asking clarification (0-1) */
				clarificationThreshold?: number;
				/** Threshold for suggesting root cause found (0-1) */
				rootCauseThreshold?: number;
				/** Threshold for deeper probing (0-1) */
				probingThreshold?: number;
			};
		}>(),

		// Multi-step Config (for causal_analysis, guided_analysis)
		maxSteps: integer("max_steps").default(7).notNull(),
		stepConfig: jsonb("step_config").$type<{
			/** Minimum steps before early termination allowed */
			minSteps?: number;
			/** Early termination conditions */
			earlyTermination?: {
				/** Root cause confidence threshold for early completion */
				rootCauseConfidence?: number;
				/** Allow user-initiated completion */
				allowUserInitiated?: boolean;
				/** Detect and handle circular reasoning */
				detectCircularReasoning?: boolean;
			};
		}>(),

		// Status
		/** One default per exercise_type (enforced by application logic) */
		isDefault: boolean("is_default").default(false).notNull(),
		active: boolean("active").default(true).notNull(),

		// Timestamps
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("ai_template_exercise_type_idx").on(t.exerciseType),
		index("ai_template_is_default_idx").on(t.isDefault).where(sql`${t.isDefault} = true`),
		index("ai_template_active_idx").on(t.active),
	]
);

/**
 * Relations for AI Evaluation Templates.
 */
export const aiEvaluationTemplateRelations = relations(aiEvaluationTemplate, ({ many }) => ({
	exercises: many(exercise),
}));

/**
 * TypeScript types for AI Evaluation Template.
 */
export type AiEvaluationTemplate = typeof aiEvaluationTemplate.$inferSelect;
export type NewAiEvaluationTemplate = typeof aiEvaluationTemplate.$inferInsert;
