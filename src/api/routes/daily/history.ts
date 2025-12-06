import { and, count, desc, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyAssignment, exercise, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { DailyDateParamSchema, DailyHistoryQuerySchema } from "../../lib/validations/content";
import type { BillingVariables } from "../../middleware/billing";

type DailyContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/daily/history - Get past daily assignments with pagination.
 */
export async function getDailyHistory(c: DailyContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = DailyHistoryQuerySchema.safeParse(c.req.query());

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit, status } = parseResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [eq(dailyAssignment.userId, user.id)];

	if (status) {
		conditions.push(eq(dailyAssignment.status, status));
	}

	// Get total count
	const [countResult] = await db
		.select({ count: count() })
		.from(dailyAssignment)
		.where(and(...conditions));

	const totalCount = countResult?.count ?? 0;

	// Get assignments with exercise and module info
	const assignments = await db
		.select({
			id: dailyAssignment.id,
			assignedDate: dailyAssignment.assignedDate,
			assignmentType: dailyAssignment.assignmentType,
			status: dailyAssignment.status,
			completedAt: dailyAssignment.completedAt,
			bestScore: dailyAssignment.bestScore,
			totalAttempts: dailyAssignment.totalAttempts,
			expiresAt: dailyAssignment.expiresAt,
			originalDate: dailyAssignment.originalDate,
			createdAt: dailyAssignment.createdAt,
			exerciseId: exercise.id,
			exerciseTitle: exercise.title,
			exerciseSlug: exercise.slug,
			exerciseType: exercise.exerciseType,
			exerciseLevel: exercise.level,
			exerciseDifficulty: exercise.difficulty,
			exercisePoints: exercise.points,
			moduleId: module.id,
			moduleName: module.name,
			moduleSlug: module.slug,
			moduleIcon: module.icon,
			moduleColor: module.color,
		})
		.from(dailyAssignment)
		.innerJoin(exercise, eq(dailyAssignment.exerciseId, exercise.id))
		.innerJoin(module, eq(dailyAssignment.moduleId, module.id))
		.where(and(...conditions))
		.orderBy(desc(dailyAssignment.assignedDate))
		.limit(limit)
		.offset(offset);

	// Transform to response format
	const transformedAssignments = assignments.map((a) => ({
		id: a.id,
		assignedDate: a.assignedDate,
		assignmentType: a.assignmentType,
		status: a.status,
		completedAt: a.completedAt,
		bestScore: a.bestScore,
		totalAttempts: a.totalAttempts,
		expiresAt: a.expiresAt,
		originalDate: a.originalDate,
		exercise: {
			id: a.exerciseId,
			title: a.exerciseTitle,
			slug: a.exerciseSlug,
			exerciseType: a.exerciseType,
			level: a.exerciseLevel,
			difficulty: a.exerciseDifficulty,
			points: a.exercisePoints,
		},
		module: {
			id: a.moduleId,
			name: a.moduleName,
			slug: a.moduleSlug,
			icon: a.moduleIcon,
			color: a.moduleColor,
		},
	}));

	return c.json({
		success: true,
		assignments: transformedAssignments,
		pagination: {
			page,
			limit,
			total: totalCount,
			totalPages: Math.ceil(totalCount / limit),
		},
	});
}

/**
 * GET /api/daily/history/:date - Get assignment(s) for a specific date.
 */
export async function getDailyHistoryByDate(c: DailyContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = DailyDateParamSchema.safeParse({ date: c.req.param("date") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid date",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { date } = parseResult.data;

	// Get assignments for the specified date
	const assignments = await db
		.select({
			id: dailyAssignment.id,
			assignedDate: dailyAssignment.assignedDate,
			assignmentType: dailyAssignment.assignmentType,
			status: dailyAssignment.status,
			completedAt: dailyAssignment.completedAt,
			bestScore: dailyAssignment.bestScore,
			totalAttempts: dailyAssignment.totalAttempts,
			expiresAt: dailyAssignment.expiresAt,
			originalDate: dailyAssignment.originalDate,
			createdAt: dailyAssignment.createdAt,
			exerciseId: exercise.id,
			exerciseTitle: exercise.title,
			exerciseSlug: exercise.slug,
			exerciseDescription: exercise.description,
			exerciseType: exercise.exerciseType,
			exerciseLevel: exercise.level,
			exerciseDifficulty: exercise.difficulty,
			exercisePoints: exercise.points,
			exerciseEstimatedDuration: exercise.estimatedDurationSeconds,
			moduleId: module.id,
			moduleName: module.name,
			moduleSlug: module.slug,
			moduleIcon: module.icon,
			moduleColor: module.color,
		})
		.from(dailyAssignment)
		.innerJoin(exercise, eq(dailyAssignment.exerciseId, exercise.id))
		.innerJoin(module, eq(dailyAssignment.moduleId, module.id))
		.where(and(eq(dailyAssignment.userId, user.id), eq(dailyAssignment.assignedDate, date)))
		.orderBy(dailyAssignment.createdAt);

	// Transform to response format
	const transformedAssignments = assignments.map((a) => ({
		id: a.id,
		assignedDate: a.assignedDate,
		assignmentType: a.assignmentType,
		status: a.status,
		completedAt: a.completedAt,
		bestScore: a.bestScore,
		totalAttempts: a.totalAttempts,
		expiresAt: a.expiresAt,
		originalDate: a.originalDate,
		exercise: {
			id: a.exerciseId,
			title: a.exerciseTitle,
			slug: a.exerciseSlug,
			description: a.exerciseDescription,
			exerciseType: a.exerciseType,
			level: a.exerciseLevel,
			difficulty: a.exerciseDifficulty,
			points: a.exercisePoints,
			estimatedDurationSeconds: a.exerciseEstimatedDuration,
		},
		module: {
			id: a.moduleId,
			name: a.moduleName,
			slug: a.moduleSlug,
			icon: a.moduleIcon,
			color: a.moduleColor,
		},
	}));

	return c.json({
		success: true,
		date,
		assignments: transformedAssignments,
	});
}
