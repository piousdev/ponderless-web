import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exerciseSession, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ListExerciseSessionsQuerySchema } from "../../lib/validations/exercise-session";

type ExerciseSessionsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/exercise-sessions - List exercise sessions with pagination and filtering
 */
export async function listExerciseSessions(c: ExerciseSessionsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const queryResult = ListExerciseSessionsQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: queryResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit, moduleId, status, entryPoint, sort, order } = queryResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [eq(exerciseSession.userId, user.id)];

	if (moduleId) {
		conditions.push(eq(exerciseSession.moduleId, moduleId));
	}
	if (status) {
		conditions.push(eq(exerciseSession.status, status));
	}
	if (entryPoint) {
		conditions.push(eq(exerciseSession.entryPoint, entryPoint));
	}

	// Build sort order
	const sortColumn =
		sort === "completedAt"
			? exerciseSession.completedAt
			: sort === "updatedAt"
				? exerciseSession.updatedAt
				: exerciseSession.startedAt;
	const orderFn = order === "asc" ? asc : desc;

	// Get sessions with module info
	const sessions = await db
		.select({
			id: exerciseSession.id,
			moduleId: exerciseSession.moduleId,
			entryPoint: exerciseSession.entryPoint,
			status: exerciseSession.status,
			exerciseCount: exerciseSession.exerciseCount,
			completedCount: exerciseSession.completedCount,
			currentIndex: exerciseSession.currentIndex,
			startedAt: exerciseSession.startedAt,
			completedAt: exerciseSession.completedAt,
			totalDurationSeconds: exerciseSession.totalDurationSeconds,
			totalScore: exerciseSession.totalScore,
			totalPointsEarned: exerciseSession.totalPointsEarned,
			totalMaxPoints: exerciseSession.totalMaxPoints,
			hintsUsedTotal: exerciseSession.hintsUsedTotal,
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(exerciseSession)
		.leftJoin(module, eq(exerciseSession.moduleId, module.id))
		.where(and(...conditions))
		.orderBy(orderFn(sortColumn))
		.limit(limit)
		.offset(offset);

	// Get total count
	const [countResult] = await db
		.select({
			count: sql<number>`cast(count(*) as int)`,
		})
		.from(exerciseSession)
		.where(and(...conditions));

	const total = countResult?.count ?? 0;
	const totalPages = Math.ceil(total / limit);

	return c.json({
		sessions: sessions.map((s) => ({
			...s,
			module: s.moduleId
				? {
						id: s.moduleId,
						name: s.moduleName,
						slug: s.moduleSlug,
					}
				: null,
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
