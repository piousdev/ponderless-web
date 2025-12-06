import { relations } from "drizzle-orm";
import {
	index,
	integer,
	jsonb,
	pgTable,
	smallint,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { exerciseAttempt } from "./exercise-attempt";

/**
 * Session step response tracks individual step responses within multi-step exercises.
 *
 * Used for exercise types like:
 * - causal_analysis: Step 0 (problem definition) + Steps 1-5 (why questions)
 * - guided_analysis: Multiple structured analysis steps
 *
 * Key features:
 * - Stores AI-generated prompts (for steps where prompt is dynamically created)
 * - Enables step-by-step analytics
 * - Supports session resumption at step level
 */
export const sessionStepResponse = pgTable(
	"session_step_response",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		attemptId: uuid("attempt_id")
			.notNull()
			.references(() => exerciseAttempt.id, { onDelete: "cascade" }),

		// Step identification
		stepNumber: smallint("step_number").notNull(), // 0-indexed
		stepTitle: text("step_title"), // Cached from exercise content or AI-generated

		// Prompt (may be from exercise definition or AI-generated)
		prompt: text("prompt").notNull(),
		aiGeneratedPrompt: text("ai_generated_prompt"), // If AI generated a custom prompt based on previous answers

		// User response
		response: jsonb("response")
			.$type<{
				text?: string; // Open-ended text response
				selectedChips?: string[]; // Selected suggestion chips
				selectedOptionId?: string; // Single choice
				selectedOptionIds?: string[]; // Multiple choice
			}>()
			.notNull(),

		// Timing
		startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
		completedAt: timestamp("completed_at", { withTimezone: true }),
		durationSeconds: integer("duration_seconds"),

		// AI feedback for this step (if applicable)
		aiFeedback: jsonb("ai_feedback").$type<{
			score?: number;
			feedback?: string;
			suggestions?: string[];
		}>(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("session_step_response_attempt_id_idx").on(t.attemptId),
		index("session_step_response_attempt_step_idx").on(t.attemptId, t.stepNumber),
	]
);

export const sessionStepResponseRelations = relations(sessionStepResponse, ({ one }) => ({
	attempt: one(exerciseAttempt, {
		fields: [sessionStepResponse.attemptId],
		references: [exerciseAttempt.id],
	}),
}));
