import { eq } from "drizzle-orm";

import { db } from "../index";
import { aiEvaluationTemplate } from "../schema/ai-evaluation-template";

/**
 * Default AI evaluation templates extracted from hardcoded prompts in
 * /src/api/lib/ai/causal-analysis.ts
 *
 * These templates allow admins to customize AI evaluation behavior without
 * modifying code. Each exercise type can have a default template.
 */

// =============================================================================
// Causal Analysis Prompts (from causal-analysis.ts)
// =============================================================================

const CAUSAL_ANALYSIS_QUESTION_SYSTEM_PROMPT = `You are a root cause analysis coach helping users identify the underlying causes of problems.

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

const CAUSAL_ANALYSIS_SUMMARY_SYSTEM_PROMPT = `You are a thoughtful coach providing a personalized summary of someone's root cause analysis.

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

const CAUSAL_ANALYSIS_QUESTION_USER_PROMPT_TEMPLATE = `**Problem Statement:** "{{problem}}"

{{#if previous_steps}}
**Previous Analysis:**
{{#each previous_steps}}
Step {{this.stepNumber}}:
Q: {{this.question}}
A: {{this.answer}}
{{/each}}
{{/if}}

**Current Step:** {{step_number}} of max {{max_steps}}

{{#if last_answer}}The user's last answer was: "{{last_answer}}"{{else}}This is the first question after the problem statement.{{/if}}

Generate the next question to help identify the root cause. {{#if near_end}}We're near the end of the analysis - make this question particularly probing to reach the root cause.{{/if}}`;

// =============================================================================
// Generic Prompts for Open-Ended and Scenario Types
// =============================================================================

const OPEN_ENDED_EVALUATION_PROMPT = `You are an expert evaluator assessing a user's response to an open-ended thinking exercise.

## Evaluation Criteria

Evaluate the response based on:
1. **Depth of Analysis** (0-25 points): Does the response go beyond surface-level thinking?
2. **Evidence & Reasoning** (0-25 points): Are claims supported with examples or logical reasoning?
3. **Clarity & Structure** (0-25 points): Is the response well-organized and clear?
4. **Critical Thinking** (0-25 points): Does it show consideration of multiple perspectives or tradeoffs?

## Instructions

- Be fair but thorough
- Provide specific feedback on what was done well and areas for improvement
- Score should reflect the quality of thinking, not just length
- A perfect score (100) should be rare and require exceptional insight

Return a JSON object with:
- score (0-100)
- feedback (2-3 sentences of specific, actionable feedback)
- strengths (1-2 bullet points)
- improvements (1-2 bullet points)`;

const SCENARIO_EVALUATION_PROMPT = `You are an expert evaluator assessing a user's response to a scenario-based thinking exercise.

## Context

The user has been presented with a real-world scenario and asked to analyze it or propose a course of action.

## Evaluation Criteria

Evaluate the response based on:
1. **Situation Understanding** (0-25 points): Does the response demonstrate clear understanding of the scenario?
2. **Analysis Quality** (0-25 points): Is the analysis thorough and considers relevant factors?
3. **Practical Application** (0-25 points): Are proposed actions realistic and actionable?
4. **Risk Awareness** (0-25 points): Does it acknowledge potential challenges or tradeoffs?

## Instructions

- Consider the practical feasibility of suggestions
- Value concrete, specific recommendations over vague advice
- Reward responses that acknowledge uncertainty appropriately
- Assess whether the response would work in the real world

Return a JSON object with:
- score (0-100)
- feedback (2-3 sentences of specific, actionable feedback)
- strengths (1-2 bullet points)
- improvements (1-2 bullet points)`;

// =============================================================================
// Template Definitions
// =============================================================================

interface TemplateDefinition {
	readonly name: string;
	readonly description: string;
	readonly exerciseType:
		| "causal_analysis"
		| "guided_analysis"
		| "open_ended"
		| "scenario"
		| "reflection"
		| null;
	readonly questionSystemPrompt: string | null;
	readonly questionUserPromptTemplate: string | null;
	readonly summarySystemPrompt: string | null;
	readonly evaluationSystemPrompt: string | null;
	readonly model: string;
	readonly temperature: string;
	readonly maxTokensQuestion: number;
	readonly maxTokensEvaluation: number;
	readonly maxSteps: number;
	readonly isDefault: boolean;
	readonly classificationRules: object | null;
	readonly stepConfig: object | null;
}

const defaultTemplates: readonly TemplateDefinition[] = [
	// Causal Analysis - Default template for root cause analysis exercises
	{
		name: "Causal Analysis Default",
		description:
			"Default template for causal analysis exercises using the 5 Whys methodology. Adapts questions based on answer classification.",
		exerciseType: "causal_analysis",
		questionSystemPrompt: CAUSAL_ANALYSIS_QUESTION_SYSTEM_PROMPT,
		questionUserPromptTemplate: CAUSAL_ANALYSIS_QUESTION_USER_PROMPT_TEMPLATE,
		summarySystemPrompt: CAUSAL_ANALYSIS_SUMMARY_SYSTEM_PROMPT,
		evaluationSystemPrompt: null,
		model: "gpt-4o-mini",
		temperature: "0.3",
		maxTokensQuestion: 500,
		maxTokensEvaluation: 1000,
		maxSteps: 7,
		isDefault: true,
		classificationRules: {
			enabledClassifications: [
				"brief",
				"detailed",
				"uncertain",
				"human_error",
				"systemic",
				"assumption_based",
			],
			confidenceThresholds: {
				clarificationThreshold: 0.3,
				rootCauseThreshold: 0.8,
				probingThreshold: 0.5,
			},
		},
		stepConfig: {
			minSteps: 3,
			earlyTermination: {
				rootCauseConfidence: 0.9,
				allowUserInitiated: true,
				detectCircularReasoning: true,
			},
		},
	},

	// Open-Ended - Default template for free-form response evaluation
	{
		name: "Open-Ended Evaluation Default",
		description:
			"Default template for evaluating open-ended exercise responses. Focuses on depth, evidence, clarity, and critical thinking.",
		exerciseType: "open_ended",
		questionSystemPrompt: null,
		questionUserPromptTemplate: null,
		summarySystemPrompt: null,
		evaluationSystemPrompt: OPEN_ENDED_EVALUATION_PROMPT,
		model: "gpt-4o-mini",
		temperature: "0.3",
		maxTokensQuestion: 500,
		maxTokensEvaluation: 800,
		maxSteps: 1,
		isDefault: true,
		classificationRules: null,
		stepConfig: null,
	},

	// Scenario - Default template for scenario-based exercise evaluation
	{
		name: "Scenario Evaluation Default",
		description:
			"Default template for evaluating scenario-based exercise responses. Emphasizes practical application and risk awareness.",
		exerciseType: "scenario",
		questionSystemPrompt: null,
		questionUserPromptTemplate: null,
		summarySystemPrompt: null,
		evaluationSystemPrompt: SCENARIO_EVALUATION_PROMPT,
		model: "gpt-4o-mini",
		temperature: "0.3",
		maxTokensQuestion: 500,
		maxTokensEvaluation: 800,
		maxSteps: 1,
		isDefault: true,
		classificationRules: null,
		stepConfig: null,
	},

	// Guided Analysis - Similar to causal but with more structured prompts
	{
		name: "Guided Analysis Default",
		description:
			"Default template for guided analysis exercises. Similar to causal analysis but with more structured step progression.",
		exerciseType: "guided_analysis",
		questionSystemPrompt: CAUSAL_ANALYSIS_QUESTION_SYSTEM_PROMPT,
		questionUserPromptTemplate: CAUSAL_ANALYSIS_QUESTION_USER_PROMPT_TEMPLATE,
		summarySystemPrompt: CAUSAL_ANALYSIS_SUMMARY_SYSTEM_PROMPT,
		evaluationSystemPrompt: null,
		model: "gpt-4o-mini",
		temperature: "0.3",
		maxTokensQuestion: 500,
		maxTokensEvaluation: 1000,
		maxSteps: 5,
		isDefault: true,
		classificationRules: {
			enabledClassifications: [
				"brief",
				"detailed",
				"uncertain",
				"human_error",
				"systemic",
				"assumption_based",
			],
			confidenceThresholds: {
				clarificationThreshold: 0.3,
				rootCauseThreshold: 0.8,
				probingThreshold: 0.5,
			},
		},
		stepConfig: {
			minSteps: 2,
			earlyTermination: {
				rootCauseConfidence: 0.85,
				allowUserInitiated: true,
				detectCircularReasoning: true,
			},
		},
	},

	// Reflection - Default template for reflection exercises
	{
		name: "Reflection Evaluation Default",
		description:
			"Default template for evaluating reflection exercise responses. Focuses on self-awareness and insight.",
		exerciseType: "reflection",
		questionSystemPrompt: null,
		questionUserPromptTemplate: null,
		summarySystemPrompt: null,
		evaluationSystemPrompt: `You are an expert evaluator assessing a user's reflection exercise response.

## Evaluation Criteria

Evaluate the response based on:
1. **Self-Awareness** (0-25 points): Does the response show genuine introspection?
2. **Specificity** (0-25 points): Are reflections grounded in specific examples?
3. **Insight Quality** (0-25 points): Does it reveal meaningful learning or patterns?
4. **Forward Application** (0-25 points): Is there consideration of how to apply insights?

## Instructions

- Value honesty and vulnerability over polished responses
- Look for evidence of genuine thought, not generic statements
- Reward specific examples and concrete takeaways
- Consider the emotional intelligence demonstrated

Return a JSON object with:
- score (0-100)
- feedback (2-3 sentences of supportive, specific feedback)
- strengths (1-2 bullet points)
- improvements (1-2 bullet points)`,
		model: "gpt-4o-mini",
		temperature: "0.4",
		maxTokensQuestion: 500,
		maxTokensEvaluation: 800,
		maxSteps: 1,
		isDefault: true,
		classificationRules: null,
		stepConfig: null,
	},
];

/**
 * Seeds the default AI evaluation templates into the database.
 *
 * Uses upsert pattern based on name for idempotent re-runs.
 * Templates marked as `isDefault: true` become the fallback for
 * exercises of that type without a specific template assigned.
 */
export async function seedAiTemplates(): Promise<void> {
	console.log("Seeding AI evaluation templates...");

	for (const template of defaultTemplates) {
		// Check if template exists by name
		const existing = await db
			.select({ id: aiEvaluationTemplate.id })
			.from(aiEvaluationTemplate)
			.where(eq(aiEvaluationTemplate.name, template.name))
			.limit(1);

		if (existing.length > 0) {
			// Update existing template
			await db
				.update(aiEvaluationTemplate)
				.set({
					description: template.description,
					exerciseType: template.exerciseType,
					questionSystemPrompt: template.questionSystemPrompt,
					questionUserPromptTemplate: template.questionUserPromptTemplate,
					summarySystemPrompt: template.summarySystemPrompt,
					evaluationSystemPrompt: template.evaluationSystemPrompt,
					model: template.model,
					temperature: template.temperature,
					maxTokensQuestion: template.maxTokensQuestion,
					maxTokensEvaluation: template.maxTokensEvaluation,
					maxSteps: template.maxSteps,
					isDefault: template.isDefault,
					classificationRules: template.classificationRules,
					stepConfig: template.stepConfig,
					updatedAt: new Date(),
				})
				.where(eq(aiEvaluationTemplate.name, template.name));

			console.log(`  Updated: ${template.name}`);
		} else {
			// Insert new template
			await db.insert(aiEvaluationTemplate).values({
				name: template.name,
				description: template.description,
				exerciseType: template.exerciseType,
				questionSystemPrompt: template.questionSystemPrompt,
				questionUserPromptTemplate: template.questionUserPromptTemplate,
				summarySystemPrompt: template.summarySystemPrompt,
				evaluationSystemPrompt: template.evaluationSystemPrompt,
				model: template.model,
				temperature: template.temperature,
				maxTokensQuestion: template.maxTokensQuestion,
				maxTokensEvaluation: template.maxTokensEvaluation,
				maxSteps: template.maxSteps,
				isDefault: template.isDefault,
				classificationRules: template.classificationRules,
				stepConfig: template.stepConfig,
			});

			console.log(`  Created: ${template.name}`);
		}
	}

	console.log(`AI templates seeded: ${defaultTemplates.length} templates`);
}
