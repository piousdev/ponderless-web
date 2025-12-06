/**
 * Generic AI Evaluation Service
 *
 * Evaluates user responses for open_ended, scenario, and reflection exercise types.
 * Uses templates loaded from the database with fallback to hardcoded prompts.
 */

import { ContentFilterFinishReasonError, LengthFinishReasonError } from "openai/core/error";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { logger } from "../logger";
import type { ExerciseType } from "../validations/content";
import { DEFAULT_MODEL, openai } from "./client";
import { type AITemplateConfig, getTemplateForExercise } from "./template-loader";

// =============================================================================
// Types
// =============================================================================

/** Request for evaluating a user response */
export interface EvaluateResponseRequest {
	/** Exercise ID for loading custom AI template */
	readonly exerciseId: string;
	/** Type of exercise being evaluated */
	readonly exerciseType: ExerciseType;
	/** The exercise prompt/question */
	readonly prompt: string;
	/** Additional context for the exercise (optional) */
	readonly context?: string;
	/** The user's response text */
	readonly userResponse: string;
	/** User's first name for personalization (optional) */
	readonly userName?: string;
	/** Scoring rubric if available (optional) */
	readonly scoringRubric?: ScoringRubric;
}

/** Scoring rubric structure */
export interface ScoringRubric {
	readonly criteria: readonly RubricCriterion[];
}

/** Individual rubric criterion */
export interface RubricCriterion {
	readonly name: string;
	readonly weight: number;
	readonly levels: readonly RubricLevel[];
}

/** Level within a rubric criterion */
export interface RubricLevel {
	readonly score: number;
	readonly description: string;
}

/** Response from evaluation */
export interface EvaluateResponseResult {
	/** Overall score from 0-100 */
	readonly score: number;
	/** Detailed feedback for the user */
	readonly feedback: string;
	/** Scores for individual criteria (if rubric provided) */
	readonly criteriaScores?: readonly CriterionScore[];
	/** Key strengths identified */
	readonly strengths: readonly string[];
	/** Areas for improvement */
	readonly improvements: readonly string[];
	/** Suggested next steps or actions */
	readonly nextSteps?: string;
}

/** Score for individual criterion */
export interface CriterionScore {
	readonly name: string;
	readonly score: number;
	readonly feedback: string;
}

// =============================================================================
// Zod Schemas for AI Response
// =============================================================================

const CriterionScoreSchema = z.object({
	name: z.string().describe("Name of the criterion being scored"),
	score: z.number().min(0).max(100).describe("Score for this criterion (0-100)"),
	feedback: z.string().describe("Brief feedback for this specific criterion"),
});

const EvaluationResponseSchema = z.object({
	reasoning: z
		.string()
		.describe("Step-by-step analysis of the response against the evaluation criteria"),
	score: z.number().min(0).max(100).describe("Overall score from 0-100"),
	feedback: z
		.string()
		.min(50)
		.describe("Constructive feedback that helps the user understand their performance"),
	criteriaScores: z
		.array(CriterionScoreSchema)
		.optional()
		.describe("Individual scores per criterion if rubric was provided"),
	strengths: z
		.array(z.string())
		.min(1)
		.max(3)
		.describe("1-3 specific strengths demonstrated in the response"),
	improvements: z
		.array(z.string())
		.min(1)
		.max(3)
		.describe("1-3 specific areas where the response could be improved"),
	nextSteps: z.string().optional().describe("A concrete action or suggestion for improvement"),
});

// =============================================================================
// Default System Prompts
// =============================================================================

const DEFAULT_OPEN_ENDED_PROMPT = `You are an expert evaluator assessing written responses.

Evaluate the response based on:
1. **Relevance** - Does it directly address the prompt?
2. **Depth** - Does it show thoughtful analysis and consideration?
3. **Clarity** - Is it well-structured and easy to understand?
4. **Evidence** - Does it support claims with reasoning or examples?

Provide constructive feedback that:
- Acknowledges specific strengths
- Identifies concrete areas for improvement
- Suggests actionable next steps

Be encouraging but honest. Focus on helping the user improve.

Return your response in the specified JSON format.`;

const DEFAULT_SCENARIO_PROMPT = `You are an expert evaluator assessing responses to scenario-based exercises.

Evaluate the response based on:
1. **Situation Understanding** - Does the response demonstrate understanding of the scenario's key elements?
2. **Analysis Quality** - Does it identify important factors, relationships, and implications?
3. **Decision Reasoning** - Is the reasoning sound, logical, and well-justified?
4. **Practical Application** - Are suggestions realistic and actionable?

Consider the scenario's context when evaluating. A good response should:
- Show clear understanding of the situation
- Consider multiple perspectives or factors
- Provide well-reasoned conclusions or recommendations
- Be practical and implementable

Return your response in the specified JSON format.`;

const DEFAULT_REFLECTION_PROMPT = `You are a supportive coach evaluating personal reflection exercises.

Evaluate the reflection based on:
1. **Self-Awareness** - Does the user show genuine introspection?
2. **Depth of Thinking** - Does the reflection go beyond surface-level observations?
3. **Connections** - Does the user connect insights to their life or goals?
4. **Growth Orientation** - Does the reflection indicate openness to learning and change?

Important: Be supportive and encouraging. Reflections are personal, so:
- Validate the effort and honesty shown
- Gently encourage deeper exploration
- Avoid being judgmental
- Focus on the quality of the thinking process, not "right answers"

Return your response in the specified JSON format.`;

/** Map exercise types to their default prompts */
const DEFAULT_PROMPTS: Partial<Record<ExerciseType, string>> = {
	open_ended: DEFAULT_OPEN_ENDED_PROMPT,
	scenario: DEFAULT_SCENARIO_PROMPT,
	reflection: DEFAULT_REFLECTION_PROMPT,
};

// =============================================================================
// Main Evaluation Function
// =============================================================================

/**
 * Evaluates a user's response for open_ended, scenario, or reflection exercises.
 * Uses AI templates when available, falling back to default prompts.
 */
export async function evaluateResponse(
	request: EvaluateResponseRequest
): Promise<EvaluateResponseResult> {
	const { exerciseId, exerciseType, prompt, context, userResponse, userName, scoringRubric } =
		request;

	// Validate exercise type
	if (!["open_ended", "scenario", "reflection"].includes(exerciseType)) {
		throw new Error(`Evaluation not supported for exercise type: ${exerciseType}`);
	}

	// Load template configuration
	let templateConfig: AITemplateConfig | null = null;
	try {
		templateConfig = await getTemplateForExercise(exerciseId);
		logger.debug(
			{ exerciseId, templateSource: templateConfig.source },
			"Loaded AI template for evaluation"
		);
	} catch (error) {
		logger.warn({ err: error, exerciseId }, "Failed to load template, using defaults");
	}

	// Determine system prompt and model settings
	const systemPrompt =
		templateConfig?.evaluationSystemPrompt ||
		DEFAULT_PROMPTS[exerciseType] ||
		DEFAULT_OPEN_ENDED_PROMPT;
	const model = templateConfig?.model || DEFAULT_MODEL;
	const temperature = templateConfig?.temperature ?? 0.3;
	const maxTokens = templateConfig?.maxTokensEvaluation ?? 1000;

	// Build user prompt with all context
	const userPrompt = buildUserPrompt({
		exerciseType,
		prompt,
		context,
		userResponse,
		userName,
		scoringRubric,
	});

	try {
		const completion = await openai.chat.completions.parse({
			model,
			messages: [
				{ role: "system", content: systemPrompt },
				{ role: "user", content: userPrompt },
			],
			response_format: zodResponseFormat(EvaluationResponseSchema, "evaluation_response"),
			temperature,
			max_tokens: maxTokens,
		});

		const message = completion.choices[0]?.message;

		if (message?.refusal) {
			throw new Error(`AI refused to evaluate response: ${message.refusal}`);
		}

		if (!message?.parsed) {
			throw new Error("Failed to parse evaluation response from AI");
		}

		const aiResponse = message.parsed;

		logger.info(
			{ exerciseId, exerciseType, score: aiResponse.score },
			"Response evaluation completed"
		);

		return {
			score: aiResponse.score,
			feedback: aiResponse.feedback,
			criteriaScores: aiResponse.criteriaScores,
			strengths: aiResponse.strengths,
			improvements: aiResponse.improvements,
			nextSteps: aiResponse.nextSteps,
		};
	} catch (error) {
		if (error instanceof LengthFinishReasonError) {
			throw new Error("Response truncated: evaluation exceeded token limit");
		}
		if (error instanceof ContentFilterFinishReasonError) {
			throw new Error("Response blocked by content filter");
		}
		logger.error({ err: error, exerciseId }, "Evaluation failed");
		throw error;
	}
}

// =============================================================================
// Helper Functions
// =============================================================================

interface BuildUserPromptParams {
	readonly exerciseType: ExerciseType;
	readonly prompt: string;
	readonly context?: string;
	readonly userResponse: string;
	readonly userName?: string;
	readonly scoringRubric?: ScoringRubric;
}

function buildUserPrompt(params: BuildUserPromptParams): string {
	const { exerciseType, prompt, context, userResponse, userName, scoringRubric } = params;

	let userPrompt = "";

	// Add user name if provided
	if (userName) {
		userPrompt += `**User's Name:** ${userName}\n\n`;
	}

	// Add exercise type context
	userPrompt += `**Exercise Type:** ${exerciseType.replace("_", " ")}\n\n`;

	// Add context if provided
	if (context) {
		userPrompt += `**Context:**\n${context}\n\n`;
	}

	// Add the prompt/question
	userPrompt += `**Prompt:**\n${prompt}\n\n`;

	// Add the user's response
	userPrompt += `**User's Response:**\n${userResponse}\n\n`;

	// Add scoring rubric if provided
	if (scoringRubric && scoringRubric.criteria.length > 0) {
		userPrompt += "**Scoring Rubric:**\n";
		for (const criterion of scoringRubric.criteria) {
			userPrompt += `\n${criterion.name} (weight: ${criterion.weight}%):\n`;
			for (const level of criterion.levels) {
				userPrompt += `  - Score ${level.score}: ${level.description}\n`;
			}
		}
		userPrompt += "\n";
	}

	userPrompt += "Please evaluate this response and provide detailed feedback.";

	return userPrompt;
}
