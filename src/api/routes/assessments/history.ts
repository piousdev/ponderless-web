import { and, count, desc, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { assessmentAttempt, assessmentType } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	AssessmentHistoryQuerySchema,
	AssessmentIdParamSchema,
	NextAssessmentQuerySchema,
} from "../../lib/validations/assessment";

type AssessmentsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/assessments/history - List completed assessments for the current user.
 */
export async function listAssessmentHistory(c: AssessmentsContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = AssessmentHistoryQuerySchema.safeParse(c.req.query());

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit, assessmentTypeId, status } = parseResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [eq(assessmentAttempt.userId, user.id)];

	if (assessmentTypeId) {
		conditions.push(eq(assessmentAttempt.assessmentTypeId, assessmentTypeId));
	}

	if (status) {
		conditions.push(eq(assessmentAttempt.status, status));
	}

	// Get total count
	const [countResult] = await db
		.select({ count: count() })
		.from(assessmentAttempt)
		.where(and(...conditions));

	const totalCount = countResult?.count ?? 0;

	// Get assessment history with type info
	const attempts = await db
		.select({
			id: assessmentAttempt.id,
			assessmentTypeId: assessmentAttempt.assessmentTypeId,
			assessmentTypeName: assessmentType.name,
			assessmentTypeSlug: assessmentType.slug,
			startedAt: assessmentAttempt.startedAt,
			completedAt: assessmentAttempt.completedAt,
			durationSeconds: assessmentAttempt.durationSeconds,
			status: assessmentAttempt.status,
			rawScore: assessmentAttempt.rawScore,
			percentileRank: assessmentAttempt.percentileRank,
			subscaleScores: assessmentAttempt.subscaleScores,
		})
		.from(assessmentAttempt)
		.innerJoin(assessmentType, eq(assessmentAttempt.assessmentTypeId, assessmentType.id))
		.where(and(...conditions))
		.orderBy(desc(assessmentAttempt.startedAt))
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		assessments: attempts.map((a) => ({
			id: a.id,
			assessmentType: {
				id: a.assessmentTypeId,
				name: a.assessmentTypeName,
				slug: a.assessmentTypeSlug,
			},
			startedAt: a.startedAt,
			completedAt: a.completedAt,
			durationSeconds: a.durationSeconds,
			status: a.status,
			rawScore: a.rawScore,
			percentileRank: a.percentileRank,
			subscaleScores: a.subscaleScores,
		})),
		pagination: {
			page,
			limit,
			total: totalCount,
			totalPages: Math.ceil(totalCount / limit),
		},
	});
}

/**
 * GET /api/assessments/:id - Get a specific assessment result.
 */
export async function getAssessmentById(c: AssessmentsContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = AssessmentIdParamSchema.safeParse({ id: c.req.param("id") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid assessment ID",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = parseResult.data;

	// Get assessment with type info
	const [attempt] = await db
		.select({
			id: assessmentAttempt.id,
			userId: assessmentAttempt.userId,
			assessmentTypeId: assessmentAttempt.assessmentTypeId,
			assessmentTypeName: assessmentType.name,
			assessmentTypeSlug: assessmentType.slug,
			assessmentTypeMaxScore: assessmentType.maxScore,
			startedAt: assessmentAttempt.startedAt,
			completedAt: assessmentAttempt.completedAt,
			durationSeconds: assessmentAttempt.durationSeconds,
			status: assessmentAttempt.status,
			rawScore: assessmentAttempt.rawScore,
			percentileRank: assessmentAttempt.percentileRank,
			subscaleScores: assessmentAttempt.subscaleScores,
			responses: assessmentAttempt.responses,
			adaptationsTriggered: assessmentAttempt.adaptationsTriggered,
		})
		.from(assessmentAttempt)
		.innerJoin(assessmentType, eq(assessmentAttempt.assessmentTypeId, assessmentType.id))
		.where(eq(assessmentAttempt.id, id))
		.limit(1);

	if (!attempt) {
		return c.json({ error: "Assessment not found" }, 404);
	}

	if (attempt.userId !== user.id) {
		return c.json({ error: "Unauthorized" }, 403);
	}

	return c.json({
		success: true,
		assessment: {
			id: attempt.id,
			assessmentType: {
				id: attempt.assessmentTypeId,
				name: attempt.assessmentTypeName,
				slug: attempt.assessmentTypeSlug,
				maxScore: attempt.assessmentTypeMaxScore,
			},
			startedAt: attempt.startedAt,
			completedAt: attempt.completedAt,
			durationSeconds: attempt.durationSeconds,
			status: attempt.status,
			rawScore: attempt.rawScore,
			percentileRank: attempt.percentileRank,
			subscaleScores: attempt.subscaleScores,
			responses: attempt.responses,
			adaptationsTriggered: attempt.adaptationsTriggered,
		},
	});
}

/**
 * GET /api/assessments/next - Get next available assessment date for each type.
 */
export async function getNextAssessmentDates(c: AssessmentsContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = NextAssessmentQuerySchema.safeParse(c.req.query());

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { assessmentTypeId } = parseResult.data;

	// Get all active assessment types (or specific one)
	const typeConditions = [eq(assessmentType.active, true)];
	if (assessmentTypeId) {
		typeConditions.push(eq(assessmentType.id, assessmentTypeId));
	}

	const types = await db
		.select({
			id: assessmentType.id,
			name: assessmentType.name,
			slug: assessmentType.slug,
			frequencyDays: assessmentType.frequencyDays,
		})
		.from(assessmentType)
		.where(and(...typeConditions));

	// For each type, find the user's most recent completed attempt
	const results = await Promise.all(
		types.map(async (type) => {
			const [lastAttempt] = await db
				.select({
					completedAt: assessmentAttempt.completedAt,
				})
				.from(assessmentAttempt)
				.where(
					and(
						eq(assessmentAttempt.userId, user.id),
						eq(assessmentAttempt.assessmentTypeId, type.id),
						eq(assessmentAttempt.status, "completed")
					)
				)
				.orderBy(desc(assessmentAttempt.completedAt))
				.limit(1);

			// Check for in-progress attempts
			const [inProgressAttempt] = await db
				.select({
					id: assessmentAttempt.id,
					startedAt: assessmentAttempt.startedAt,
				})
				.from(assessmentAttempt)
				.where(
					and(
						eq(assessmentAttempt.userId, user.id),
						eq(assessmentAttempt.assessmentTypeId, type.id),
						eq(assessmentAttempt.status, "in_progress")
					)
				)
				.limit(1);

			let nextAvailableDate: Date | null = null;
			let isAvailable = true;

			if (lastAttempt?.completedAt) {
				nextAvailableDate = new Date(lastAttempt.completedAt);
				nextAvailableDate.setDate(nextAvailableDate.getDate() + type.frequencyDays);
				isAvailable = nextAvailableDate <= new Date();
			}

			return {
				assessmentType: {
					id: type.id,
					name: type.name,
					slug: type.slug,
				},
				frequencyDays: type.frequencyDays,
				lastCompletedAt: lastAttempt?.completedAt ?? null,
				nextAvailableDate: nextAvailableDate?.toISOString() ?? null,
				isAvailable,
				hasInProgress: !!inProgressAttempt,
				inProgressAttemptId: inProgressAttempt?.id ?? null,
			};
		})
	);

	return c.json({
		success: true,
		assessments: results,
	});
}
