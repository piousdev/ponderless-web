/**
 * Exercise Content Validation Schemas
 *
 * Type-specific Zod schemas for exercise content validation.
 * Each exercise type has its own content structure with required fields.
 */

import { z } from "zod";
import { type ExerciseType, ExerciseTypeSchema } from "./content";

// Re-export for convenience
export { ExerciseTypeSchema, type ExerciseType };

// ============================================================================
// Common Content Components
// ============================================================================

/** Resource link for additional reading */
const ResourceSchema = z.object({
	title: z.string().min(1).max(200),
	url: z.string().url(),
});

/** Common optional fields present in all content types */
const CommonContentFields = z.object({
	hints: z.array(z.string().max(500)).max(5).optional(),
	explanation: z.string().max(2000).optional(),
	resources: z.array(ResourceSchema).max(5).optional(),
});

// ============================================================================
// Multiple Choice Content
// ============================================================================

const MultipleChoiceOptionSchema = z.object({
	id: z.string().min(1).max(50),
	text: z.string().min(1).max(500),
	isCorrect: z.boolean().optional().default(false),
	partialCredit: z.number().min(0).max(1).optional(),
});

export const MultipleChoiceContentSchema = CommonContentFields.extend({
	question: z.string().min(1).max(1000),
	options: z
		.array(MultipleChoiceOptionSchema)
		.min(2, "At least 2 options required")
		.max(6, "Maximum 6 options allowed")
		.refine(
			(options) => options.some((o) => o.isCorrect),
			"At least one option must be marked as correct"
		),
});

// ============================================================================
// Open-Ended Content
// ============================================================================

export const OpenEndedContentSchema = CommonContentFields.extend({
	prompt: z.string().min(1).max(2000),
	context: z.string().max(2000).optional(),
	minWords: z.number().int().min(1).max(500).optional(),
	maxWords: z.number().int().min(10).max(2000).optional(),
}).refine((data) => !data.minWords || !data.maxWords || data.minWords <= data.maxWords, {
	message: "minWords must be less than or equal to maxWords",
	path: ["minWords"],
});

// ============================================================================
// Scenario Content
// ============================================================================

export const ScenarioContentSchema = CommonContentFields.extend({
	scenario: z.string().min(1).max(3000),
	prompt: z.string().min(1).max(1000),
	context: z.string().max(2000).optional(),
	minWords: z.number().int().min(1).max(500).optional(),
	maxWords: z.number().int().min(10).max(2000).optional(),
}).refine((data) => !data.minWords || !data.maxWords || data.minWords <= data.maxWords, {
	message: "minWords must be less than or equal to maxWords",
	path: ["minWords"],
});

// ============================================================================
// Ranking Content
// ============================================================================

const RankingItemSchema = z.object({
	id: z.string().min(1).max(50),
	text: z.string().min(1).max(300),
	correctOrder: z.number().int().min(1).optional(),
});

export const RankingContentSchema = CommonContentFields.extend({
	question: z.string().min(1).max(1000).optional(),
	items: z
		.array(RankingItemSchema)
		.min(3, "At least 3 items required for ranking")
		.max(10, "Maximum 10 items allowed"),
});

// ============================================================================
// Matching Content
// ============================================================================

const MatchingPairSchema = z.object({
	left: z.string().min(1).max(300),
	right: z.string().min(1).max(300),
});

export const MatchingContentSchema = CommonContentFields.extend({
	question: z.string().min(1).max(1000).optional(),
	pairs: z
		.array(MatchingPairSchema)
		.min(3, "At least 3 pairs required for matching")
		.max(8, "Maximum 8 pairs allowed"),
});

// ============================================================================
// Reflection Content
// ============================================================================

export const ReflectionContentSchema = CommonContentFields.extend({
	prompt: z.string().min(1).max(2000),
	context: z.string().max(2000).optional(),
	guidingQuestions: z.array(z.string().max(500)).max(5).optional(),
	minWords: z.number().int().min(1).max(500).optional(),
	maxWords: z.number().int().min(10).max(2000).optional(),
}).refine((data) => !data.minWords || !data.maxWords || data.minWords <= data.maxWords, {
	message: "minWords must be less than or equal to maxWords",
	path: ["minWords"],
});

// ============================================================================
// Timed Decision Content
// ============================================================================

const TimedDecisionOptionSchema = z.object({
	id: z.string().min(1).max(50),
	text: z.string().min(1).max(500),
	isOptimal: z.boolean().optional().default(false),
	score: z.number().min(0).max(100).optional(),
});

export const TimedDecisionContentSchema = CommonContentFields.extend({
	scenario: z.string().min(1).max(2000),
	question: z.string().min(1).max(1000),
	options: z
		.array(TimedDecisionOptionSchema)
		.min(2, "At least 2 options required")
		.max(5, "Maximum 5 options allowed"),
	timeLimitSeconds: z.number().int().min(10).max(300).default(60),
	showCountdown: z.boolean().optional().default(true),
});

// ============================================================================
// Multi-Step Exercise Content (guided_analysis, causal_analysis)
// ============================================================================

const StepInputTypeSchema = z.enum(["open_ended", "chips", "multiple_choice"]);

const ExerciseStepSchema = z.object({
	stepNumber: z.number().int().min(1).max(10),
	title: z.string().min(1).max(100),
	prompt: z.string().min(1).max(2000),
	inputType: StepInputTypeSchema,
	chips: z.array(z.string().max(100)).max(20).optional(),
	minWords: z.number().int().min(1).max(500).optional(),
	maxWords: z.number().int().min(10).max(2000).optional(),
	aiGenerated: z.boolean().optional().default(false),
	aiPromptTemplate: z.string().max(2000).optional(),
});

export const GuidedAnalysisContentSchema = CommonContentFields.extend({
	context: z.string().max(3000).optional(),
	initialPrompt: z.string().min(1).max(2000),
	steps: z
		.array(ExerciseStepSchema)
		.min(2, "At least 2 steps required")
		.max(10, "Maximum 10 steps allowed"),
});

export const CausalAnalysisContentSchema = CommonContentFields.extend({
	context: z.string().max(3000).optional(),
	initialPrompt: z.string().min(1).max(2000),
	problemChips: z.array(z.string().max(100)).max(20).optional(),
	maxSteps: z.number().int().min(3).max(10).default(7),
	steps: z.array(ExerciseStepSchema).optional(),
});

// ============================================================================
// Discriminated Content Schema
// ============================================================================

/**
 * Get the content schema for a specific exercise type.
 * Used for runtime validation.
 */
export function getContentSchemaForType(exerciseType: ExerciseType): z.ZodType {
	const schemas: Record<ExerciseType, z.ZodType> = {
		multiple_choice: MultipleChoiceContentSchema,
		open_ended: OpenEndedContentSchema,
		scenario: ScenarioContentSchema,
		ranking: RankingContentSchema,
		matching: MatchingContentSchema,
		reflection: ReflectionContentSchema,
		timed_decision: TimedDecisionContentSchema,
		guided_analysis: GuidedAnalysisContentSchema,
		causal_analysis: CausalAnalysisContentSchema,
	};
	return schemas[exerciseType];
}

/**
 * Validate exercise content based on its type.
 * Returns a discriminated result with parsed data or error.
 */
export function validateExerciseContent(
	exerciseType: ExerciseType,
	content: unknown
): { success: true; data: unknown } | { success: false; error: z.ZodError } {
	const schema = getContentSchemaForType(exerciseType);
	const result = schema.safeParse(content);
	if (result.success) {
		return { success: true, data: result.data };
	}
	return { success: false, error: result.error };
}

// ============================================================================
// Type Exports
// ============================================================================

export type MultipleChoiceContent = z.infer<typeof MultipleChoiceContentSchema>;
export type OpenEndedContent = z.infer<typeof OpenEndedContentSchema>;
export type ScenarioContent = z.infer<typeof ScenarioContentSchema>;
export type RankingContent = z.infer<typeof RankingContentSchema>;
export type MatchingContent = z.infer<typeof MatchingContentSchema>;
export type ReflectionContent = z.infer<typeof ReflectionContentSchema>;
export type TimedDecisionContent = z.infer<typeof TimedDecisionContentSchema>;
export type GuidedAnalysisContent = z.infer<typeof GuidedAnalysisContentSchema>;
export type CausalAnalysisContent = z.infer<typeof CausalAnalysisContentSchema>;

export type ExerciseContent =
	| MultipleChoiceContent
	| OpenEndedContent
	| ScenarioContent
	| RankingContent
	| MatchingContent
	| ReflectionContent
	| TimedDecisionContent
	| GuidedAnalysisContent
	| CausalAnalysisContent;
