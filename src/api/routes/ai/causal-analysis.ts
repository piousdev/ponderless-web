import type { Context } from "hono";
import { z } from "zod";
import {
	type CausalStepResponse,
	CircuitBreakerOpenError,
	generateQuestion as generateCausalQuestion,
	generateSummary as generateCausalSummary,
} from "../../lib/ai/causal-analysis";
import type { AuthVariables } from "../../lib/auth/middleware";

/**
 * Schema for generating a question in causal analysis.
 */
const GenerateQuestionSchema = z.object({
	problem: z.string().min(10, "Problem must be at least 10 characters"),
	previousSteps: z
		.array(
			z.object({
				stepNumber: z.number().int().min(1),
				question: z.string(),
				answer: z.string(),
			})
		)
		.default([]),
	stepNumber: z.number().int().min(1),
	maxSteps: z.number().int().min(3).max(10).optional().default(7),
});

/**
 * Schema for generating a summary after completing the analysis.
 */
const GenerateSummarySchema = z.object({
	problem: z.string().min(10),
	steps: z
		.array(
			z.object({
				stepNumber: z.number().int().min(1),
				question: z.string(),
				answer: z.string(),
			})
		)
		.min(1, "At least one step is required"),
});

/**
 * POST /api/ai/causal-analysis/question - Generate the next question
 */
export async function generateQuestion(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		return c.json({ error: "Invalid JSON body" }, 400);
	}

	const parseResult = GenerateQuestionSchema.safeParse(body);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { problem, previousSteps, stepNumber, maxSteps } = parseResult.data;

	try {
		const result = await generateCausalQuestion({
			problem,
			previousSteps: previousSteps as readonly CausalStepResponse[],
			stepNumber,
			maxSteps,
		});

		return c.json(result);
	} catch (error) {
		// Circuit breaker open - service temporarily unavailable
		if (error instanceof CircuitBreakerOpenError) {
			return c.json(
				{ error: "AI service is temporarily unavailable. Please try again in 30 seconds." },
				503
			);
		}
		return c.json({ error: "Failed to generate question" }, 500);
	}
}

/**
 * Extracts the user's first name from their full name.
 */
function getFirstName(fullName: string | null | undefined): string | undefined {
	if (!fullName) return undefined;
	const firstName = fullName.trim().split(/\s+/)[0];
	return firstName || undefined;
}

/**
 * POST /api/ai/causal-analysis/summary - Generate a summary after completing the analysis
 */
export async function generateAnalysisSummary(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		return c.json({ error: "Invalid JSON body" }, 400);
	}

	const parseResult = GenerateSummarySchema.safeParse(body);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { problem, steps } = parseResult.data;

	try {
		const result = await generateCausalSummary({
			problem,
			steps: steps as readonly CausalStepResponse[],
			userName: getFirstName(currentUser.name),
		});

		return c.json(result);
	} catch (error) {
		// Circuit breaker open - service temporarily unavailable
		if (error instanceof CircuitBreakerOpenError) {
			return c.json(
				{ error: "AI service is temporarily unavailable. Please try again in 30 seconds." },
				503
			);
		}
		return c.json({ error: "Failed to generate summary" }, 500);
	}
}
