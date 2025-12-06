import { and, count, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { assessmentQuestion, assessmentType } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	AssessmentTypeSlugParamSchema,
	ListAssessmentTypesQuerySchema,
} from "../../lib/validations/assessment";

type AssessmentsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/assessments/types - List available assessment types.
 */
export async function listAssessmentTypes(c: AssessmentsContext): Promise<Response> {
	const parseResult = ListAssessmentTypesQuerySchema.safeParse(c.req.query());

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit, active } = parseResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [];

	// Default to active only unless explicitly requested
	if (active === undefined || active === true) {
		conditions.push(eq(assessmentType.active, true));
	}

	// Get total count
	const [countResult] = await db
		.select({ count: count() })
		.from(assessmentType)
		.where(conditions.length > 0 ? and(...conditions) : undefined);

	const totalCount = countResult?.count ?? 0;

	// Get assessment types
	const types = await db
		.select({
			id: assessmentType.id,
			name: assessmentType.name,
			slug: assessmentType.slug,
			description: assessmentType.description,
			durationMinutes: assessmentType.durationMinutes,
			questionCount: assessmentType.questionCount,
			frequencyDays: assessmentType.frequencyDays,
			subscales: assessmentType.subscales,
		})
		.from(assessmentType)
		.where(conditions.length > 0 ? and(...conditions) : undefined)
		.orderBy(assessmentType.name)
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		assessmentTypes: types,
		pagination: {
			page,
			limit,
			total: totalCount,
			totalPages: Math.ceil(totalCount / limit),
		},
	});
}

/**
 * GET /api/assessments/types/:slug - Get assessment type details with questions.
 */
export async function getAssessmentTypeBySlug(c: AssessmentsContext): Promise<Response> {
	const parseResult = AssessmentTypeSlugParamSchema.safeParse({ slug: c.req.param("slug") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid assessment type slug",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { slug } = parseResult.data;

	// Get assessment type
	const [foundType] = await db
		.select({
			id: assessmentType.id,
			name: assessmentType.name,
			slug: assessmentType.slug,
			description: assessmentType.description,
			durationMinutes: assessmentType.durationMinutes,
			questionCount: assessmentType.questionCount,
			scoringMethod: assessmentType.scoringMethod,
			maxScore: assessmentType.maxScore,
			subscales: assessmentType.subscales,
			frequencyDays: assessmentType.frequencyDays,
			active: assessmentType.active,
		})
		.from(assessmentType)
		.where(eq(assessmentType.slug, slug))
		.limit(1);

	if (!foundType) {
		return c.json({ error: "Assessment type not found" }, 404);
	}

	if (!foundType.active) {
		return c.json({ error: "Assessment type not found" }, 404);
	}

	// Get questions for this assessment type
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
				eq(assessmentQuestion.assessmentTypeId, foundType.id),
				eq(assessmentQuestion.active, true)
			)
		)
		.orderBy(assessmentQuestion.questionNumber);

	return c.json({
		success: true,
		assessmentType: {
			id: foundType.id,
			name: foundType.name,
			slug: foundType.slug,
			description: foundType.description,
			durationMinutes: foundType.durationMinutes,
			questionCount: foundType.questionCount,
			scoringMethod: foundType.scoringMethod,
			maxScore: foundType.maxScore,
			subscales: foundType.subscales,
			frequencyDays: foundType.frequencyDays,
		},
		questions,
	});
}
