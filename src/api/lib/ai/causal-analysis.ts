import { ContentFilterFinishReasonError, LengthFinishReasonError } from "openai/core/error";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { logger } from "../logger";
import { DEFAULT_MODEL, openai } from "./client";
import { type AITemplateConfig, getTemplateForExercise } from "./template-loader";

// =============================================================================
// Constants
// =============================================================================

/** Maximum retry attempts for transient failures */
const MAX_RETRIES = 3;

/** Base delay for exponential backoff in ms */
const BASE_DELAY_MS = 1000;

/** Maximum delay cap for backoff in ms (prevents unbounded growth) */
const MAX_DELAY_MS = 10000;

/** Maximum context length in characters before warning (rough estimate: ~4 chars per token) */
const MAX_CONTEXT_CHARS = 12000;

/** Circuit breaker: failures before opening */
const CIRCUIT_FAILURE_THRESHOLD = 5;

/** Circuit breaker: time to wait before half-open (ms) */
const CIRCUIT_RESET_TIMEOUT_MS = 30000;

/** Circuit breaker: sliding window for counting failures (ms) - failures older than this are ignored */
const CIRCUIT_FAILURE_WINDOW_MS = 60000;

// =============================================================================
// Circuit Breaker
// =============================================================================

type CircuitState = "closed" | "open" | "half-open";

/**
 * Circuit breaker event types for monitoring.
 */
export type CircuitBreakerEvent =
	| { type: "state_change"; from: CircuitState; to: CircuitState; name: string }
	| { type: "failure_recorded"; count: number; threshold: number; name: string }
	| { type: "success_recorded"; name: string }
	| { type: "manual_override"; action: "open" | "close"; name: string };

/**
 * Listener function for circuit breaker events.
 */
type CircuitBreakerListener = (event: CircuitBreakerEvent) => void;

/** Global event listeners for all circuit breakers */
const circuitBreakerListeners: CircuitBreakerListener[] = [];

/**
 * Subscribe to circuit breaker events for monitoring.
 * Returns an unsubscribe function.
 */
export function onCircuitBreakerEvent(listener: CircuitBreakerListener): () => void {
	circuitBreakerListeners.push(listener);
	return () => {
		const index = circuitBreakerListeners.indexOf(listener);
		if (index > -1) {
			circuitBreakerListeners.splice(index, 1);
		}
	};
}

/**
 * Emit an event to all listeners.
 */
function emitCircuitBreakerEvent(event: CircuitBreakerEvent): void {
	for (const listener of circuitBreakerListeners) {
		try {
			listener(event);
		} catch (_error) {}
	}
}

/**
 * Circuit breaker to prevent cascading failures when AI service is down.
 * - CLOSED: Normal operation, requests go through
 * - OPEN: Service is failing, requests are rejected immediately
 * - HALF-OPEN: Testing if service recovered, one request allowed
 *
 * Features:
 * - Time-windowed failure counting (sliding window)
 * - Manual override (forceOpen/forceClose)
 * - Event emission for monitoring
 */
class CircuitBreaker {
	private state: CircuitState = "closed";
	private failureTimestamps: number[] = [];
	private lastFailureTime = 0;
	private readonly name: string;

	constructor(name: string) {
		this.name = name;
	}

	/**
	 * Transition to a new state with event emission.
	 */
	private transitionTo(newState: CircuitState): void {
		if (this.state === newState) return;
		const from = this.state;
		this.state = newState;
		emitCircuitBreakerEvent({ type: "state_change", from, to: newState, name: this.name });
	}

	/**
	 * Get failures within the sliding window.
	 */
	private getRecentFailureCount(): number {
		const now = Date.now();
		const windowStart = now - CIRCUIT_FAILURE_WINDOW_MS;
		// Filter out old failures
		this.failureTimestamps = this.failureTimestamps.filter((ts) => ts > windowStart);
		return this.failureTimestamps.length;
	}

	/**
	 * Check if request should be allowed through.
	 */
	canExecute(): boolean {
		if (this.state === "closed") {
			return true;
		}

		if (this.state === "open") {
			// Check if enough time has passed to try again
			const timeSinceFailure = Date.now() - this.lastFailureTime;
			if (timeSinceFailure >= CIRCUIT_RESET_TIMEOUT_MS) {
				this.transitionTo("half-open");
				return true;
			}
			return false;
		}

		// half-open: allow one request
		return true;
	}

	/**
	 * Record a successful request.
	 */
	recordSuccess(): void {
		this.failureTimestamps = []; // Clear failure history on success
		this.transitionTo("closed");
		emitCircuitBreakerEvent({ type: "success_recorded", name: this.name });
	}

	/**
	 * Record a failed request.
	 */
	recordFailure(): void {
		const now = Date.now();
		this.failureTimestamps.push(now);
		this.lastFailureTime = now;

		const recentFailures = this.getRecentFailureCount();

		emitCircuitBreakerEvent({
			type: "failure_recorded",
			count: recentFailures,
			threshold: CIRCUIT_FAILURE_THRESHOLD,
			name: this.name,
		});

		if (this.state === "half-open") {
			// Failed during test, reopen
			this.transitionTo("open");
			return;
		}

		if (recentFailures >= CIRCUIT_FAILURE_THRESHOLD) {
			this.transitionTo("open");
		}
	}

	/**
	 * Get current circuit state for monitoring.
	 */
	getState(): {
		state: CircuitState;
		failureCount: number;
		windowMs: number;
		thresholdMs: number;
	} {
		return {
			state: this.state,
			failureCount: this.getRecentFailureCount(),
			windowMs: CIRCUIT_FAILURE_WINDOW_MS,
			thresholdMs: CIRCUIT_RESET_TIMEOUT_MS,
		};
	}

	/**
	 * Force the circuit to open (manual override for ops team).
	 */
	forceOpen(): void {
		this.transitionTo("open");
		this.lastFailureTime = Date.now(); // Start the reset timer
		emitCircuitBreakerEvent({ type: "manual_override", action: "open", name: this.name });
	}

	/**
	 * Force the circuit to close (manual override for ops team).
	 */
	forceClose(): void {
		this.failureTimestamps = [];
		this.transitionTo("closed");
		emitCircuitBreakerEvent({ type: "manual_override", action: "close", name: this.name });
	}
}

/**
 * Error thrown when circuit breaker is open.
 */
export class CircuitBreakerOpenError extends Error {
	constructor(serviceName: string) {
		super(`Service "${serviceName}" is temporarily unavailable. Please try again later.`);
		this.name = "CircuitBreakerOpenError";
	}
}

// Shared circuit breakers for AI operations
const questionCircuitBreaker = new CircuitBreaker("causal-question");
const summaryCircuitBreaker = new CircuitBreaker("causal-summary");

/**
 * Get the status of all causal analysis circuit breakers for monitoring.
 */
export function getCircuitBreakerStatus(): {
	question: ReturnType<CircuitBreaker["getState"]>;
	summary: ReturnType<CircuitBreaker["getState"]>;
} {
	return {
		question: questionCircuitBreaker.getState(),
		summary: summaryCircuitBreaker.getState(),
	};
}

/**
 * Force open a specific circuit breaker (ops team manual override).
 */
export function forceOpenCircuit(circuit: "question" | "summary"): void {
	if (circuit === "question") {
		questionCircuitBreaker.forceOpen();
	} else {
		summaryCircuitBreaker.forceOpen();
	}
}

/**
 * Force close a specific circuit breaker (ops team manual override).
 */
export function forceCloseCircuit(circuit: "question" | "summary"): void {
	if (circuit === "question") {
		questionCircuitBreaker.forceClose();
	} else {
		summaryCircuitBreaker.forceClose();
	}
}

// =============================================================================
// Types
// =============================================================================

/**
 * Confidence level for AI classifications and assessments.
 */
export type ConfidenceLevel = "high" | "medium" | "low";

/**
 * Classification of the user's answer to adapt follow-up questions.
 */
export type AnswerClassification =
	| "brief"
	| "detailed"
	| "uncertain"
	| "human_error"
	| "systemic"
	| "assumption_based";

/**
 * Step response from the user's causal analysis journey.
 */
export interface CausalStepResponse {
	readonly stepNumber: number;
	readonly question: string;
	readonly answer: string;
}

/**
 * Request to generate the next question in the causal analysis.
 */
export interface GenerateQuestionRequest {
	/** The user's initial problem statement */
	readonly problem: string;
	/** Previous questions and answers in the chain */
	readonly previousSteps: readonly CausalStepResponse[];
	/** Which step we're generating (1-based) */
	readonly stepNumber: number;
	/** Maximum steps allowed (default 7) */
	readonly maxSteps?: number;
	/** Optional exercise ID for loading custom AI template */
	readonly exerciseId?: string;
}

/**
 * Response from the AI with the generated question and analysis.
 */
export interface GenerateQuestionResponse {
	readonly question: string;
	readonly answerClassification: AnswerClassification;
	readonly classificationConfidence: ConfidenceLevel;
	readonly suggestsRootCause: boolean;
	readonly reasoning: string;
}

/**
 * Request to generate a summary after completing the analysis.
 */
export interface GenerateSummaryRequest {
	readonly problem: string;
	readonly steps: readonly CausalStepResponse[];
	/** User's first name for personalization */
	readonly userName?: string;
	/** Optional exercise ID for loading custom AI template */
	readonly exerciseId?: string;
}

/**
 * A direct quote from the user's responses.
 */
export interface UserQuote {
	readonly text: string;
	readonly stepNumber: number;
}

/**
 * Response with the AI-generated summary and insights.
 */
export interface GenerateSummaryResponse {
	readonly reasoning: string;
	readonly rootCause: string;
	readonly insight: string;
	readonly countermeasure: string;
	readonly verificationQuestion: string;
	readonly confidenceLevel: ConfidenceLevel;
	/** Personalization: Key phrases quoted from user's responses */
	readonly userQuotes: readonly UserQuote[];
	/** Personalization: Patterns observed in the user's thinking */
	readonly observedPatterns: readonly string[];
	/** Personalization: What the user did well in this analysis */
	readonly acknowledgment: string;
	/** Personalization: A specific micro-action to take today */
	readonly microAction: string;
}

// =============================================================================
// Zod Schemas for Structured Outputs
// =============================================================================

/**
 * Schema for question generation response (internal - what AI returns).
 * Uses Zod with OpenAI structured outputs for guaranteed schema adherence.
 * Note: suggestsRootCause is calculated server-side to avoid incentive problems.
 */
const QuestionResponseSchema = z.object({
	reasoning: z
		.string()
		.describe(
			"Step-by-step reasoning: analyze the answer, classify it, then decide the next question"
		),
	answerClassification: z
		.enum(["brief", "detailed", "uncertain", "human_error", "systemic", "assumption_based"])
		.describe("Classification of the user's previous answer"),
	classificationConfidence: z
		.enum(["high", "medium", "low"])
		.describe(
			"How confident you are in the classification. High: clear indicators. Medium: some ambiguity. Low: multiple classifications could apply."
		),
	question: z.string().describe("The next question to ask the user"),
});

/**
 * Schema for user quotes from responses.
 */
const UserQuoteSchema = z.object({
	text: z
		.string()
		.describe("A short, meaningful phrase (3-10 words) directly quoted from the user"),
	stepNumber: z.number().int().min(1).describe("Which step this quote came from"),
});

/**
 * Schema for summary generation response.
 */
const SummaryResponseSchema = z.object({
	reasoning: z
		.string()
		.min(1)
		.describe("Step-by-step analysis of the causal chain to identify the deepest root cause"),
	rootCause: z.string().min(1).describe("The identified root cause in one sentence"),
	insight: z
		.string()
		.min(1)
		.describe("A key insight about the user's thinking pattern (1-2 sentences)"),
	countermeasure: z
		.string()
		.min(1)
		.describe("A preventive action that addresses the root cause, not just the symptom"),
	verificationQuestion: z
		.string()
		.min(1)
		.describe("A question to verify the root cause: 'If we address X, would Y still occur?'"),
	confidenceLevel: z
		.enum(["high", "medium", "low"])
		.describe("Confidence in the identified root cause"),
	userQuotes: z
		.array(UserQuoteSchema)
		.min(1)
		.max(3)
		.describe(
			"REQUIRED: Extract 1-3 short phrases (3-10 words each) DIRECTLY quoted from the user's answers. These must be exact words the user wrote."
		),
	observedPatterns: z
		.array(z.string().min(1))
		.min(1)
		.max(3)
		.describe(
			"REQUIRED: 1-3 observations about HOW the user analyzed this problem. Start each with 'You...' (e.g., 'You pushed past surface-level explanations')"
		),
	acknowledgment: z
		.string()
		.min(10)
		.describe(
			"REQUIRED: One sentence (min 10 chars) acknowledging what the user did well. Be specific to their actual analysis, using 'you' language."
		),
	microAction: z
		.string()
		.min(10)
		.describe(
			"REQUIRED: A specific, concrete action (min 10 chars) the user can take TODAY. Start with a verb like 'Write', 'List', 'Set', 'Spend'. NOT vague like 'Consider' or 'Think about'."
		),
});

// =============================================================================
// System Prompts
// =============================================================================

const QUESTION_SYSTEM_PROMPT = `You are a root cause analysis coach helping users identify the underlying causes of problems.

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

const SUMMARY_SYSTEM_PROMPT = `You are a thoughtful coach providing a personalized summary of someone's root cause analysis.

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

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Delays execution for a specified number of milliseconds.
 */
function delay(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Determines if an error is retryable (transient network/API issues).
 */
function isRetryableError(error: unknown): boolean {
	if (error instanceof LengthFinishReasonError) return false;
	if (error instanceof ContentFilterFinishReasonError) return false;

	// Check for network/timeout errors
	if (error instanceof Error) {
		const message = error.message.toLowerCase();
		if (message.includes("timeout")) return true;
		if (message.includes("network")) return true;
		if (message.includes("econnreset")) return true;
		if (message.includes("socket hang up")) return true;
		if (message.includes("rate limit")) return true;
		if (message.includes("429")) return true;
		if (message.includes("500")) return true;
		if (message.includes("502")) return true;
		if (message.includes("503")) return true;
		if (message.includes("504")) return true;
	}

	return false;
}

/**
 * Executes a function with exponential backoff retry logic and circuit breaker protection.
 */
async function withRetry<T>(
	fn: () => Promise<T>,
	operation: string,
	circuitBreaker: CircuitBreaker,
	maxRetries: number = MAX_RETRIES
): Promise<T> {
	// Check circuit breaker first
	if (!circuitBreaker.canExecute()) {
		throw new CircuitBreakerOpenError(operation);
	}

	let lastError: unknown;

	for (let attempt = 0; attempt <= maxRetries; attempt++) {
		try {
			const result = await fn();
			// Success - record it and close circuit if needed
			circuitBreaker.recordSuccess();
			return result;
		} catch (error) {
			lastError = error;

			// Don't retry non-transient errors
			if (!isRetryableError(error)) {
				// Non-transient errors don't count against circuit breaker
				throw error;
			}

			// Record failure for circuit breaker
			circuitBreaker.recordFailure();

			// Don't retry if we've exhausted attempts
			if (attempt === maxRetries) {
				throw error;
			}

			// Full Jitter with cap (AWS recommended pattern)
			// Provides better spread than additive jitter, prevents unbounded growth
			const cap = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** attempt);
			const backoffMs = Math.random() * cap;
			await delay(backoffMs);
		}
	}

	throw lastError;
}

/**
 * Estimates context length and logs a warning if it's getting large.
 */
function checkContextLength(context: string, _operation: string): void {
	const length = context.length;
	if (length > MAX_CONTEXT_CHARS) {
	}
}

// =============================================================================
// Main Functions
// =============================================================================

/**
 * Generates an adaptive question based on the user's problem and previous answers.
 * Uses OpenAI structured outputs for guaranteed schema adherence.
 * Includes retry logic for transient failures and context length monitoring.
 * Supports custom AI templates when exerciseId is provided.
 */
export async function generateQuestion(
	request: GenerateQuestionRequest
): Promise<GenerateQuestionResponse> {
	const { problem, previousSteps, stepNumber, maxSteps = 7, exerciseId } = request;

	// Load template configuration (falls back to defaults if no exerciseId or template)
	let templateConfig: AITemplateConfig | null = null;
	if (exerciseId) {
		try {
			templateConfig = await getTemplateForExercise(exerciseId);
			logger.debug(
				{ exerciseId, templateSource: templateConfig.source },
				"Loaded AI template for question generation"
			);
		} catch (error) {
			logger.warn({ err: error, exerciseId }, "Failed to load template, using defaults");
		}
	}

	// Use template config or fallback to hardcoded defaults
	const systemPrompt = templateConfig?.questionSystemPrompt || QUESTION_SYSTEM_PROMPT;
	const model = templateConfig?.model || DEFAULT_MODEL;
	const temperature = templateConfig?.temperature ?? 0.3;
	const maxTokens = templateConfig?.maxTokensQuestion ?? 500;
	const effectiveMaxSteps = templateConfig?.maxSteps ?? maxSteps;

	// Build the conversation context
	let conversationContext = `**Problem Statement:** "${problem}"\n\n`;

	if (previousSteps.length > 0) {
		conversationContext += "**Previous Analysis:**\n";
		for (const step of previousSteps) {
			conversationContext += `\nStep ${step.stepNumber}:\n`;
			conversationContext += `Q: ${step.question}\n`;
			conversationContext += `A: ${step.answer}\n`;
		}
	}

	const lastAnswer = previousSteps[previousSteps.length - 1]?.answer;
	const userPrompt = `${conversationContext}
**Current Step:** ${stepNumber} of max ${effectiveMaxSteps}

${lastAnswer ? `The user's last answer was: "${lastAnswer}"` : "This is the first question after the problem statement."}

Generate the next question to help identify the root cause. ${
		stepNumber >= effectiveMaxSteps - 1
			? "We're near the end of the analysis - make this question particularly probing to reach the root cause."
			: ""
	}`;

	// Check context length
	const fullContext = systemPrompt + userPrompt;
	checkContextLength(fullContext, "generateQuestion");

	return withRetry(
		async () => {
			try {
				const completion = await openai.chat.completions.parse({
					model,
					messages: [
						{ role: "system", content: systemPrompt },
						{ role: "user", content: userPrompt },
					],
					response_format: zodResponseFormat(QuestionResponseSchema, "question_response"),
					temperature,
					max_tokens: maxTokens,
				});

				const message = completion.choices[0]?.message;

				if (message?.refusal) {
					throw new Error(`AI refused to generate question: ${message.refusal}`);
				}

				if (!message?.parsed) {
					throw new Error("Failed to parse question response from AI");
				}

				const aiResponse = message.parsed;

				// Calculate suggestsRootCause server-side to avoid incentive problems
				// Only suggest root cause when classification is systemic with high confidence
				const suggestsRootCause =
					aiResponse.answerClassification === "systemic" &&
					aiResponse.classificationConfidence === "high";

				return {
					...aiResponse,
					suggestsRootCause,
				};
			} catch (error) {
				if (error instanceof LengthFinishReasonError) {
					throw new Error("Response truncated: question generation exceeded token limit");
				}
				if (error instanceof ContentFilterFinishReasonError) {
					throw new Error("Response blocked by content filter");
				}
				throw error;
			}
		},
		"generateQuestion",
		questionCircuitBreaker
	);
}

/**
 * Generates a summary and insights after the user completes the causal analysis.
 * Uses OpenAI structured outputs for guaranteed schema adherence.
 * Includes retry logic for transient failures and personalization support.
 * Supports custom AI templates when exerciseId is provided.
 */
export async function generateSummary(
	request: GenerateSummaryRequest
): Promise<GenerateSummaryResponse> {
	const { problem, steps, userName, exerciseId } = request;

	// Load template configuration (falls back to defaults if no exerciseId or template)
	let templateConfig: AITemplateConfig | null = null;
	if (exerciseId) {
		try {
			templateConfig = await getTemplateForExercise(exerciseId);
			logger.debug(
				{ exerciseId, templateSource: templateConfig.source },
				"Loaded AI template for summary generation"
			);
		} catch (error) {
			logger.warn({ err: error, exerciseId }, "Failed to load template, using defaults");
		}
	}

	// Use template config or fallback to hardcoded defaults
	// For summary, prefer summarySystemPrompt if available, fall back to evaluationSystemPrompt
	const systemPrompt =
		templateConfig?.summarySystemPrompt ||
		templateConfig?.evaluationSystemPrompt ||
		SUMMARY_SYSTEM_PROMPT;
	const model = templateConfig?.model || DEFAULT_MODEL;
	const temperature = templateConfig?.temperature ?? 0.3;
	const maxTokens = templateConfig?.maxTokensEvaluation ?? 1000;

	// Build personalized context
	let analysisContext = "";
	if (userName) {
		analysisContext += `**User's Name:** ${userName} (use sparingly for personalization)\n\n`;
	}
	analysisContext += `**Problem Statement:** "${problem}"\n\n`;
	analysisContext += "**Analysis Chain:**\n";

	for (const step of steps) {
		analysisContext += `\nStep ${step.stepNumber}:\n`;
		analysisContext += `Q: ${step.question}\n`;
		analysisContext += `A: ${step.answer}\n`;
	}

	// Check context length
	const fullContext = systemPrompt + analysisContext;
	checkContextLength(fullContext, "generateSummary");

	return withRetry(
		async () => {
			try {
				const completion = await openai.chat.completions.parse({
					model,
					messages: [
						{ role: "system", content: systemPrompt },
						{ role: "user", content: analysisContext },
					],
					response_format: zodResponseFormat(SummaryResponseSchema, "summary_response"),
					temperature,
					max_tokens: maxTokens,
				});

				const message = completion.choices[0]?.message;

				if (message?.refusal) {
					throw new Error(`AI refused to generate summary: ${message.refusal}`);
				}

				if (!message?.parsed) {
					throw new Error("Failed to parse summary response from AI");
				}

				return message.parsed;
			} catch (error) {
				if (error instanceof LengthFinishReasonError) {
					throw new Error("Response truncated: summary generation exceeded token limit");
				}
				if (error instanceof ContentFilterFinishReasonError) {
					throw new Error("Response blocked by content filter");
				}
				throw error;
			}
		},
		"generateSummary",
		summaryCircuitBreaker
	);
}
