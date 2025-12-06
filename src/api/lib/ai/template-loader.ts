/**
 * AI Template Loading Service
 *
 * Loads AI evaluation templates with fallback chain:
 * 1. Exercise-specific template (via exercise.aiTemplateId)
 * 2. Default template for exercise type
 * 3. Hardcoded fallback prompts
 */

import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../db";
import { aiEvaluationTemplate, exercise } from "../../db/schema";
import { logger } from "../logger";
import type { ExerciseType } from "../validations/content";

// ============================================================================
// Types
// ============================================================================

/** Classification rules type matching database schema */
export interface ClassificationRules {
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
}

/** Step config type matching database schema */
export interface StepConfig {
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
}

/** Configuration loaded from template or fallback */
export interface AITemplateConfig {
	/** System prompt for question generation */
	questionSystemPrompt: string;
	/** Template for user prompt (with placeholders) */
	questionUserPromptTemplate?: string;
	/** System prompt for evaluation/summary */
	evaluationSystemPrompt: string;
	/** System prompt for summary generation */
	summarySystemPrompt?: string;
	/** AI model to use */
	model: string;
	/** Temperature for generation */
	temperature: number;
	/** Max tokens for question generation */
	maxTokensQuestion: number;
	/** Max tokens for evaluation */
	maxTokensEvaluation: number;
	/** Max steps for multi-step exercises */
	maxSteps: number;
	/** Classification rules for multi-step exercises */
	classificationRules?: ClassificationRules;
	/** Step configuration for multi-step exercises */
	stepConfig?: StepConfig;
	/** Source of the config for debugging */
	source: "exercise_template" | "default_template" | "fallback";
	/** Template ID if loaded from database */
	templateId?: string;
}

// ============================================================================
// Hardcoded Fallback Prompts
// ============================================================================

/** Fallback prompt for causal analysis question generation */
const FALLBACK_QUESTION_PROMPT = `You are a root cause analysis coach helping users identify the underlying causes of problems.

Your job: Generate the next question based on the user's previous answer to dig deeper toward the root cause.

## Question Generation Rules

1. **Adapt to answer type:**
   - Brief answer (<10 words): Ask for more detail or clarification
   - Detailed answer: Dig deeper into the causal chain
   - Uncertain answer: Help them explore with evidence-based questions
   - Human error: Ask what SYSTEM or PROCESS allowed that error to happen (never stop at human error)
   - Systemic answer: Continue probing to ensure it's truly the root cause
   - Assumption-based answer: Ask "What evidence supports this?" or "How do you know this?"

2. **Question format:**
   - Keep questions SHORT - one clear sentence
   - Can start with "Why...", "What caused...", "What led to...", or "What allowed..."
   - Ask about CAUSES and SYSTEMS, not feelings or beliefs
   - When appropriate, ask "What evidence supports this?" to push beyond assumptions

3. **Answer classification (be accurate, not optimistic):**
   - "brief": Answer is less than 10 words or lacks detail
   - "detailed": Answer provides substantial context and reasoning
   - "uncertain": Answer contains hedging language ("maybe", "I think", "not sure")
   - "human_error": Answer blames a person or individual action
   - "systemic": Answer points to processes, systems, policies, or structures
   - "assumption_based": Answer makes claims without evidence or data to support them

4. **Classification confidence:**
   - "high": Clear indicators, no ambiguity in classification
   - "medium": Some indicators present but could fit multiple categories
   - "low": Ambiguous, multiple classifications could reasonably apply

Return your response in the specified JSON format.`;

/** Fallback prompt for causal analysis summary generation */
const FALLBACK_SUMMARY_PROMPT = `You are a thoughtful coach providing a personalized summary of someone's root cause analysis.

Your goal is to make the person feel understood while delivering genuine insights. Use their actual words and recognize their effort.

IMPORTANT: If the user's name is provided, use it naturally in the acknowledgment field (e.g., "Sarah, you did well to..." or "Nice work, Alex—"). Only use it once to keep it personal but not excessive.

## Core Analysis

1. **Root Cause**: The deepest underlying cause identified (1 sentence). This should be a systemic or process-level issue, not human error.

2. **Insight**: A key observation about patterns in their thinking or the problem structure (1-2 sentences). Make this personal - what does THEIR analysis reveal about how THEY think?

3. **Countermeasure**: A PREVENTIVE action that addresses the root cause. Must be specific and actionable, not generic advice.

4. **Verification Question**: "If we address [root cause], would [original problem] still occur?"

5. **Confidence Level**: high/medium/low based on clarity of causal chain.

## Personalization (Critical)

These fields make the summary feel like it was written specifically for this person:

6. **User Quotes**: Extract 1-3 SHORT phrases (3-10 words) directly from their answers that reveal key moments in their thinking. Quote them exactly - these should feel familiar to the user.

7. **Observed Patterns**: Note 1-3 things you observed about HOW they analyzed this problem. Use "You..." language. Examples:
   - "You instinctively looked for systems, not blame"
   - "You pushed past your first answer to dig deeper"
   - "You connected the problem to bigger patterns in your life"

8. **Acknowledgment**: One sentence recognizing what they did well. Be specific, not generic praise. Reference something actual from their analysis.

9. **Micro-Action**: Give ONE specific, small action they can take TODAY. Be concrete:
   - GOOD: "Write down one situation today where this pattern shows up"
   - GOOD: "Set a 2-minute timer and list 3 things this root cause affects"
   - BAD: "Consider how this affects you" (too vague)
   - BAD: "Think about implementing changes" (not specific)

## Tone Guidelines

- Use "you" language naturally, not excessively
- Reference their actual words when possible
- Be warm but not effusive
- Focus on insight over praise
- Sound like a thoughtful coach, not a motivational poster

Return your response in the specified JSON format.`;

/** Fallback prompt for open-ended evaluation */
const FALLBACK_OPEN_ENDED_PROMPT = `You are an expert evaluator assessing written responses.

Evaluate the response based on:
1. Relevance - Does it address the prompt?
2. Depth - Does it show thoughtful analysis?
3. Clarity - Is it well-structured and clear?
4. Evidence - Does it support claims with reasoning?

Provide constructive feedback that helps the user improve.

Return your response in the specified JSON format.`;

/** Fallback prompt for scenario evaluation */
const FALLBACK_SCENARIO_PROMPT = `You are an expert evaluator assessing responses to scenario-based exercises.

Evaluate the response based on:
1. Situation Understanding - Does the response show understanding of the scenario?
2. Analysis Quality - Does it identify key factors and relationships?
3. Decision Reasoning - Is the reasoning sound and well-justified?
4. Practical Application - Are suggestions actionable and realistic?

Provide specific, constructive feedback.

Return your response in the specified JSON format.`;

/** Map of exercise types to their fallback prompts */
const FALLBACK_PROMPTS: Record<
	ExerciseType,
	{ question: string; evaluation: string; summary?: string }
> = {
	causal_analysis: {
		question: FALLBACK_QUESTION_PROMPT,
		evaluation: FALLBACK_SUMMARY_PROMPT,
		summary: FALLBACK_SUMMARY_PROMPT,
	},
	guided_analysis: {
		question: FALLBACK_QUESTION_PROMPT,
		evaluation: FALLBACK_SUMMARY_PROMPT,
		summary: FALLBACK_SUMMARY_PROMPT,
	},
	open_ended: {
		question: "",
		evaluation: FALLBACK_OPEN_ENDED_PROMPT,
	},
	scenario: {
		question: "",
		evaluation: FALLBACK_SCENARIO_PROMPT,
	},
	reflection: {
		question: "",
		evaluation: FALLBACK_OPEN_ENDED_PROMPT,
	},
	// These types don't use AI evaluation
	multiple_choice: { question: "", evaluation: "" },
	ranking: { question: "", evaluation: "" },
	matching: { question: "", evaluation: "" },
	timed_decision: { question: "", evaluation: "" },
};

// ============================================================================
// Template Loading Functions
// ============================================================================

/**
 * Load AI template configuration for an exercise.
 * Follows fallback chain: exercise template -> default template -> hardcoded fallback
 */
export async function getTemplateForExercise(exerciseId: string): Promise<AITemplateConfig> {
	try {
		// Get exercise with its template
		const [exerciseData] = await db
			.select({
				exerciseType: exercise.exerciseType,
				aiTemplateId: exercise.aiTemplateId,
			})
			.from(exercise)
			.where(eq(exercise.id, exerciseId))
			.limit(1);

		if (!exerciseData) {
			logger.warn({ exerciseId }, "Exercise not found, using fallback config");
			return getFallbackConfig("causal_analysis");
		}

		const exerciseType = exerciseData.exerciseType as ExerciseType;

		// Try exercise-specific template first
		if (exerciseData.aiTemplateId) {
			const template = await loadTemplateById(exerciseData.aiTemplateId);
			if (template) {
				logger.debug(
					{ exerciseId, templateId: exerciseData.aiTemplateId },
					"Using exercise-specific template"
				);
				return buildConfigFromTemplate(template, "exercise_template");
			}
		}

		// Try default template for exercise type
		const defaultTemplate = await loadDefaultTemplateForType(exerciseType);
		if (defaultTemplate) {
			logger.debug({ exerciseId, exerciseType }, "Using default template for type");
			return buildConfigFromTemplate(defaultTemplate, "default_template");
		}

		// Fall back to hardcoded prompts
		logger.debug({ exerciseId, exerciseType }, "Using hardcoded fallback prompts");
		return getFallbackConfig(exerciseType);
	} catch (error) {
		logger.error({ err: error, exerciseId }, "Error loading template, using fallback");
		return getFallbackConfig("causal_analysis");
	}
}

/**
 * Load a template by ID
 */
async function loadTemplateById(templateId: string) {
	const [template] = await db
		.select()
		.from(aiEvaluationTemplate)
		.where(and(eq(aiEvaluationTemplate.id, templateId), eq(aiEvaluationTemplate.active, true)))
		.limit(1);

	return template;
}

/**
 * Load the default template for an exercise type
 */
async function loadDefaultTemplateForType(exerciseType: ExerciseType) {
	// First try type-specific default
	const [typeDefault] = await db
		.select()
		.from(aiEvaluationTemplate)
		.where(
			and(
				eq(aiEvaluationTemplate.exerciseType, exerciseType),
				eq(aiEvaluationTemplate.isDefault, true),
				eq(aiEvaluationTemplate.active, true)
			)
		)
		.limit(1);

	if (typeDefault) {
		return typeDefault;
	}

	// Fall back to generic default (exerciseType = null)
	const [genericDefault] = await db
		.select()
		.from(aiEvaluationTemplate)
		.where(
			and(
				isNull(aiEvaluationTemplate.exerciseType),
				eq(aiEvaluationTemplate.isDefault, true),
				eq(aiEvaluationTemplate.active, true)
			)
		)
		.limit(1);

	return genericDefault;
}

/**
 * Build configuration from a database template
 */
function buildConfigFromTemplate(
	template: typeof aiEvaluationTemplate.$inferSelect,
	source: "exercise_template" | "default_template"
): AITemplateConfig {
	return {
		questionSystemPrompt: template.questionSystemPrompt || FALLBACK_QUESTION_PROMPT,
		questionUserPromptTemplate: template.questionUserPromptTemplate || undefined,
		evaluationSystemPrompt: template.evaluationSystemPrompt || FALLBACK_OPEN_ENDED_PROMPT,
		summarySystemPrompt: template.summarySystemPrompt || undefined,
		model: template.model,
		temperature: Number.parseFloat(template.temperature),
		maxTokensQuestion: template.maxTokensQuestion,
		maxTokensEvaluation: template.maxTokensEvaluation,
		maxSteps: template.maxSteps,
		classificationRules: template.classificationRules as ClassificationRules | undefined,
		stepConfig: template.stepConfig as StepConfig | undefined,
		source,
		templateId: template.id,
	};
}

/**
 * Get hardcoded fallback configuration
 */
function getFallbackConfig(exerciseType: ExerciseType): AITemplateConfig {
	const prompts = FALLBACK_PROMPTS[exerciseType] || FALLBACK_PROMPTS.open_ended;

	return {
		questionSystemPrompt: prompts.question,
		evaluationSystemPrompt: prompts.evaluation,
		summarySystemPrompt: prompts.summary,
		model: "gpt-4o-mini",
		temperature: 0.3,
		maxTokensQuestion: 500,
		maxTokensEvaluation: 1000,
		maxSteps: 7,
		source: "fallback",
	};
}

/**
 * Get default template configuration for a specific exercise type.
 * Useful for AI template management UI to show defaults.
 */
export async function getDefaultTemplateForType(
	exerciseType: ExerciseType
): Promise<AITemplateConfig> {
	const defaultTemplate = await loadDefaultTemplateForType(exerciseType);
	if (defaultTemplate) {
		return buildConfigFromTemplate(defaultTemplate, "default_template");
	}
	return getFallbackConfig(exerciseType);
}
