import { and, desc, eq, gte } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { assessmentAttempt, assessmentQuestion, assessmentType } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	AssessmentIdParamSchema,
	CompleteAssessmentSchema,
	SaveProgressSchema,
	StartAssessmentSchema,
} from "../../lib/validations/assessment";

type AssessmentsContext = Context<{ Variables: AuthVariables }>;

/**
 * POST /api/assessments/start - Start a new assessment.
 */
export async function startAssessment(c: AssessmentsContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = StartAssessmentSchema.safeParse(await c.req.json());

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid request body",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { assessmentTypeId } = parseResult.data;

	// Verify assessment type exists and is active
	const [foundType] = await db
		.select({
			id: assessmentType.id,
			name: assessmentType.name,
			slug: assessmentType.slug,
			frequencyDays: assessmentType.frequencyDays,
			active: assessmentType.active,
		})
		.from(assessmentType)
		.where(eq(assessmentType.id, assessmentTypeId))
		.limit(1);

	if (!foundType || !foundType.active) {
		return c.json({ error: "Assessment type not found" }, 404);
	}

	// Check for existing in-progress assessment
	const [existingInProgress] = await db
		.select({ id: assessmentAttempt.id })
		.from(assessmentAttempt)
		.where(
			and(
				eq(assessmentAttempt.userId, user.id),
				eq(assessmentAttempt.assessmentTypeId, assessmentTypeId),
				eq(assessmentAttempt.status, "in_progress")
			)
		)
		.limit(1);

	if (existingInProgress) {
		// Return existing in-progress assessment
		return c.json(
			{
				success: true,
				assessmentId: existingInProgress.id,
				message: "Resuming existing assessment",
				isResume: true,
			},
			200
		);
	}

	// Check cooldown period
	const cooldownDate = new Date();
	cooldownDate.setDate(cooldownDate.getDate() - foundType.frequencyDays);

	const [recentCompleted] = await db
		.select({
			completedAt: assessmentAttempt.completedAt,
		})
		.from(assessmentAttempt)
		.where(
			and(
				eq(assessmentAttempt.userId, user.id),
				eq(assessmentAttempt.assessmentTypeId, assessmentTypeId),
				eq(assessmentAttempt.status, "completed"),
				gte(assessmentAttempt.completedAt, cooldownDate)
			)
		)
		.orderBy(desc(assessmentAttempt.completedAt))
		.limit(1);

	if (recentCompleted?.completedAt) {
		const nextAvailable = new Date(recentCompleted.completedAt);
		nextAvailable.setDate(nextAvailable.getDate() + foundType.frequencyDays);

		return c.json(
			{
				error: "Assessment not yet available",
				nextAvailableDate: nextAvailable.toISOString(),
				frequencyDays: foundType.frequencyDays,
			},
			429
		);
	}

	// Create new assessment attempt
	const [newAttempt] = await db
		.insert(assessmentAttempt)
		.values({
			userId: user.id,
			assessmentTypeId,
			startedAt: new Date(),
			status: "in_progress",
		})
		.returning({ id: assessmentAttempt.id });

	if (!newAttempt) {
		return c.json({ error: "Failed to create assessment attempt" }, 500);
	}

	// Get questions for this assessment
	const questions = await db
		.select({
			id: assessmentQuestion.id,
			questionNumber: assessmentQuestion.questionNumber,
			text: assessmentQuestion.text,
			description: assessmentQuestion.description,
			questionType: assessmentQuestion.questionType,
			options: assessmentQuestion.options,
			subscale: assessmentQuestion.subscale,
			maxScore: assessmentQuestion.maxScore,
		})
		.from(assessmentQuestion)
		.where(
			and(
				eq(assessmentQuestion.assessmentTypeId, assessmentTypeId),
				eq(assessmentQuestion.active, true)
			)
		)
		.orderBy(assessmentQuestion.questionNumber);

	return c.json(
		{
			success: true,
			assessmentId: newAttempt.id,
			assessmentType: {
				id: foundType.id,
				name: foundType.name,
				slug: foundType.slug,
			},
			questions,
			isResume: false,
		},
		201
	);
}

/**
 * PATCH /api/assessments/:id - Save progress (partial responses).
 */
export async function saveProgress(c: AssessmentsContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const idParseResult = AssessmentIdParamSchema.safeParse({ id: c.req.param("id") });

	if (!idParseResult.success) {
		return c.json(
			{
				error: "Invalid assessment ID",
				details: idParseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = idParseResult.data;

	const bodyParseResult = SaveProgressSchema.safeParse(await c.req.json());

	if (!bodyParseResult.success) {
		return c.json(
			{
				error: "Invalid request body",
				details: bodyParseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { responses } = bodyParseResult.data;

	// Get existing attempt
	const [attempt] = await db
		.select({
			id: assessmentAttempt.id,
			userId: assessmentAttempt.userId,
			status: assessmentAttempt.status,
			responses: assessmentAttempt.responses,
		})
		.from(assessmentAttempt)
		.where(eq(assessmentAttempt.id, id))
		.limit(1);

	if (!attempt) {
		return c.json({ error: "Assessment not found" }, 404);
	}

	if (attempt.userId !== user.id) {
		return c.json({ error: "Unauthorized" }, 403);
	}

	if (attempt.status !== "in_progress") {
		return c.json({ error: "Assessment is not in progress" }, 400);
	}

	// Merge new responses with existing ones
	const existingResponses = (attempt.responses || []) as Array<{
		questionId: string;
		response: unknown;
		score: number;
		timeSpentSeconds: number;
	}>;

	const responseMap = new Map(existingResponses.map((r) => [r.questionId, r]));

	for (const newResponse of responses) {
		responseMap.set(newResponse.questionId, {
			questionId: newResponse.questionId,
			response: newResponse.response,
			score: 0, // Will be calculated on completion
			timeSpentSeconds: newResponse.timeSpentSeconds ?? 0,
		});
	}

	const mergedResponses = Array.from(responseMap.values());

	// Update attempt with merged responses
	await db
		.update(assessmentAttempt)
		.set({
			responses: mergedResponses,
		})
		.where(eq(assessmentAttempt.id, id));

	return c.json({
		success: true,
		savedCount: responses.length,
		totalResponses: mergedResponses.length,
	});
}

/**
 * POST /api/assessments/:id/complete - Submit and score the assessment.
 */
export async function completeAssessment(c: AssessmentsContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const idParseResult = AssessmentIdParamSchema.safeParse({ id: c.req.param("id") });

	if (!idParseResult.success) {
		return c.json(
			{
				error: "Invalid assessment ID",
				details: idParseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = idParseResult.data;

	const bodyParseResult = CompleteAssessmentSchema.safeParse(await c.req.json());

	if (!bodyParseResult.success) {
		return c.json(
			{
				error: "Invalid request body",
				details: bodyParseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { responses: additionalResponses } = bodyParseResult.data;

	// Get existing attempt with assessment type info
	const [attempt] = await db
		.select({
			id: assessmentAttempt.id,
			userId: assessmentAttempt.userId,
			assessmentTypeId: assessmentAttempt.assessmentTypeId,
			status: assessmentAttempt.status,
			startedAt: assessmentAttempt.startedAt,
			responses: assessmentAttempt.responses,
		})
		.from(assessmentAttempt)
		.where(eq(assessmentAttempt.id, id))
		.limit(1);

	if (!attempt) {
		return c.json({ error: "Assessment not found" }, 404);
	}

	if (attempt.userId !== user.id) {
		return c.json({ error: "Unauthorized" }, 403);
	}

	if (attempt.status !== "in_progress") {
		return c.json({ error: "Assessment is not in progress" }, 400);
	}

	// Get assessment type for scoring
	const [foundType] = await db
		.select({
			id: assessmentType.id,
			scoringMethod: assessmentType.scoringMethod,
			maxScore: assessmentType.maxScore,
			subscales: assessmentType.subscales,
		})
		.from(assessmentType)
		.where(eq(assessmentType.id, attempt.assessmentTypeId))
		.limit(1);

	if (!foundType) {
		return c.json({ error: "Assessment type not found" }, 404);
	}

	// Get all questions for scoring
	const questions = await db
		.select({
			id: assessmentQuestion.id,
			subscale: assessmentQuestion.subscale,
			weight: assessmentQuestion.weight,
			reverseScored: assessmentQuestion.reverseScored,
			maxScore: assessmentQuestion.maxScore,
		})
		.from(assessmentQuestion)
		.where(
			and(
				eq(assessmentQuestion.assessmentTypeId, attempt.assessmentTypeId),
				eq(assessmentQuestion.active, true)
			)
		);

	const questionMap = new Map(questions.map((q) => [q.id, q]));

	// Merge any additional responses
	const existingResponses = (attempt.responses || []) as Array<{
		questionId: string;
		response: unknown;
		score: number;
		timeSpentSeconds: number;
	}>;

	const responseMap = new Map(existingResponses.map((r) => [r.questionId, r]));

	if (additionalResponses) {
		for (const newResponse of additionalResponses) {
			responseMap.set(newResponse.questionId, {
				questionId: newResponse.questionId,
				response: newResponse.response,
				score: 0,
				timeSpentSeconds: newResponse.timeSpentSeconds ?? 0,
			});
		}
	}

	// Calculate scores
	let totalRawScore = 0;
	const subscaleScores: Map<string, { rawScore: number; maxScore: number; count: number }> =
		new Map();

	const scoredResponses: Array<{
		questionId: string;
		response: unknown;
		score: number;
		timeSpentSeconds: number;
	}> = [];

	for (const [questionId, response] of responseMap) {
		const question = questionMap.get(questionId);
		if (!question) continue;

		// Calculate score for this response
		let score = 0;
		const responseValue = response.response;

		if (typeof responseValue === "number") {
			score = question.reverseScored ? question.maxScore - responseValue : responseValue;

			// Apply weight
			const weight = Number(question.weight) || 1;
			score = Math.round(score * weight * 100) / 100;
		}

		totalRawScore += score;

		// Track subscale scores
		if (question.subscale) {
			const existing = subscaleScores.get(question.subscale) || {
				rawScore: 0,
				maxScore: 0,
				count: 0,
			};
			existing.rawScore += score;
			existing.maxScore += question.maxScore * (Number(question.weight) || 1);
			existing.count += 1;
			subscaleScores.set(question.subscale, existing);
		}

		scoredResponses.push({
			questionId,
			response: responseValue,
			score,
			timeSpentSeconds: response.timeSpentSeconds,
		});
	}

	// Format subscale scores for storage
	const formattedSubscaleScores = Array.from(subscaleScores.entries()).map(
		([subscale, scores]) => ({
			subscale,
			rawScore: Math.round(scores.rawScore * 100) / 100,
			scaledScore: Math.round((scores.rawScore / scores.maxScore) * 100),
			interpretation: getInterpretation(scores.rawScore / scores.maxScore),
		})
	);

	// Calculate duration
	const completedAt = new Date();
	const durationSeconds = Math.floor(
		(completedAt.getTime() - new Date(attempt.startedAt).getTime()) / 1000
	);

	// Calculate percentile (simplified - in production would use normative data)
	const percentileRank = Math.min(
		100,
		Math.max(0, Math.round((totalRawScore / foundType.maxScore) * 100))
	);

	// Update attempt with final scores
	await db
		.update(assessmentAttempt)
		.set({
			status: "completed",
			completedAt,
			durationSeconds,
			rawScore: Math.round(totalRawScore),
			percentileRank,
			subscaleScores: formattedSubscaleScores,
			responses: scoredResponses,
		})
		.where(eq(assessmentAttempt.id, id));

	return c.json({
		success: true,
		assessment: {
			id,
			status: "completed",
			completedAt: completedAt.toISOString(),
			durationSeconds,
			rawScore: Math.round(totalRawScore),
			maxScore: foundType.maxScore,
			percentileRank,
			subscaleScores: formattedSubscaleScores,
		},
	});
}

/**
 * Get interpretation text for a scaled score.
 */
function getInterpretation(scaledRatio: number): string {
	if (scaledRatio >= 0.8) return "high";
	if (scaledRatio >= 0.6) return "moderate-high";
	if (scaledRatio >= 0.4) return "moderate";
	if (scaledRatio >= 0.2) return "moderate-low";
	return "low";
}
