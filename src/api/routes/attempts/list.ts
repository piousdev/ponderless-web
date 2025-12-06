import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, exerciseAttempt, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ListAttemptsQuerySchema } from "../../lib/validations/progress";

type AttemptsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/attempts - List user's attempts with filtering and pagination
 */
export async function listAttempts(c: AttemptsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = ListAttemptsQuerySchema.safeParse(c.req.query());
	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit, exerciseId, moduleSlug, status, dateFrom, dateTo, sort, order } =
		parseResult.data;

	// Build conditions
	const conditions = [eq(exerciseAttempt.userId, user.id)];

	if (exerciseId) {
		conditions.push(eq(exerciseAttempt.exerciseId, exerciseId));
	}

	if (status) {
		conditions.push(eq(exerciseAttempt.status, status));
	}

	if (dateFrom) {
		conditions.push(gte(exerciseAttempt.createdAt, new Date(dateFrom)));
	}

	if (dateTo) {
		// Add 1 day to include the entire end date
		const endDate = new Date(dateTo);
		endDate.setDate(endDate.getDate() + 1);
		conditions.push(lte(exerciseAttempt.createdAt, endDate));
	}

	// Handle moduleSlug filter
	let moduleId: string | null = null;
	if (moduleSlug) {
		const [foundModule] = await db
			.select({ id: module.id })
			.from(module)
			.where(eq(module.slug, moduleSlug))
			.limit(1);

		if (!foundModule) {
			return c.json({ error: "Module not found" }, 404);
		}
		moduleId = foundModule.id;
		conditions.push(eq(exerciseAttempt.moduleId, moduleId));
	}

	// Build order clause
	const sortColumn =
		sort === "completedAt" ? exerciseAttempt.completedAt : exerciseAttempt.createdAt;
	const orderFn = order === "asc" ? asc : desc;

	// Get total count
	const [countResult] = await db
		.select({ count: sql<number>`cast(count(*) as int)` })
		.from(exerciseAttempt)
		.where(and(...conditions));

	const total = countResult?.count ?? 0;
	const totalPages = Math.ceil(total / limit);
	const offset = (page - 1) * limit;

	// Get attempts with exercise info
	const attempts = await db
		.select({
			id: exerciseAttempt.id,
			exerciseId: exerciseAttempt.exerciseId,
			moduleId: exerciseAttempt.moduleId,
			attemptNumber: exerciseAttempt.attemptNumber,
			startedAt: exerciseAttempt.startedAt,
			completedAt: exerciseAttempt.completedAt,
			durationSeconds: exerciseAttempt.durationSeconds,
			status: exerciseAttempt.status,
			score: exerciseAttempt.score,
			pointsEarned: exerciseAttempt.pointsEarned,
			maxPoints: exerciseAttempt.maxPoints,
			createdAt: exerciseAttempt.createdAt,
			// Exercise info
			exerciseTitle: exercise.title,
			exerciseType: exercise.exerciseType,
			exerciseLevel: exercise.level,
			// Module info
			moduleSlug: module.slug,
			moduleName: module.name,
		})
		.from(exerciseAttempt)
		.innerJoin(exercise, eq(exerciseAttempt.exerciseId, exercise.id))
		.innerJoin(module, eq(exerciseAttempt.moduleId, module.id))
		.where(and(...conditions))
		.orderBy(orderFn(sortColumn))
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		attempts: attempts.map((a) => ({
			id: a.id,
			exerciseId: a.exerciseId,
			moduleId: a.moduleId,
			attemptNumber: a.attemptNumber,
			startedAt: a.startedAt,
			completedAt: a.completedAt,
			durationSeconds: a.durationSeconds,
			status: a.status,
			score: a.score,
			pointsEarned: a.pointsEarned,
			maxPoints: a.maxPoints,
			createdAt: a.createdAt,
			exercise: {
				title: a.exerciseTitle,
				type: a.exerciseType,
				level: a.exerciseLevel,
			},
			module: {
				slug: a.moduleSlug,
				name: a.moduleName,
			},
		})),
		pagination: {
			page,
			limit,
			total,
			totalPages,
			hasMore: page < totalPages,
		},
	});
}
