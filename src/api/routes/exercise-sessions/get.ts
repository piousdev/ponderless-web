import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, exerciseAttempt, exerciseSession, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	ExerciseSessionIdParamSchema,
	GetActiveSessionQuerySchema,
} from "../../lib/validations/exercise-session";

type ExerciseSessionsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/exercise-sessions/:id - Get a single exercise session with full details
 */
export async function getExerciseSession(c: ExerciseSessionsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const paramResult = ExerciseSessionIdParamSchema.safeParse({ id: c.req.param("id") });
	if (!paramResult.success) {
		return c.json(
			{
				error: "Invalid session ID",
				details: paramResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = paramResult.data;

	// Get session with module info
	const [session] = await db
		.select({
			id: exerciseSession.id,
			userId: exerciseSession.userId,
			moduleId: exerciseSession.moduleId,
			entryPoint: exerciseSession.entryPoint,
			status: exerciseSession.status,
			exerciseCount: exerciseSession.exerciseCount,
			completedCount: exerciseSession.completedCount,
			currentIndex: exerciseSession.currentIndex,
			exerciseIds: exerciseSession.exerciseIds,
			startedAt: exerciseSession.startedAt,
			completedAt: exerciseSession.completedAt,
			lastActivityAt: exerciseSession.lastActivityAt,
			totalDurationSeconds: exerciseSession.totalDurationSeconds,
			totalPausedSeconds: exerciseSession.totalPausedSeconds,
			totalScore: exerciseSession.totalScore,
			totalPointsEarned: exerciseSession.totalPointsEarned,
			totalMaxPoints: exerciseSession.totalMaxPoints,
			hintsUsedTotal: exerciseSession.hintsUsedTotal,
			dailyAssignmentId: exerciseSession.dailyAssignmentId,
			// Module info
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(exerciseSession)
		.leftJoin(module, eq(exerciseSession.moduleId, module.id))
		.where(and(eq(exerciseSession.id, id), eq(exerciseSession.userId, user.id)))
		.limit(1);

	if (!session) {
		return c.json({ error: "Session not found" }, 404);
	}

	// Get exercises in order
	const exerciseIds = session.exerciseIds as string[];
	const exercises = await db
		.select({
			id: exercise.id,
			exerciseType: exercise.exerciseType,
			title: exercise.title,
			description: exercise.description,
			instructions: exercise.instructions,
			instructionsShort: exercise.instructionsShort,
			difficulty: exercise.difficulty,
			difficultyScore: exercise.difficultyScore,
			level: exercise.level,
			points: exercise.points,
			estimatedDurationSeconds: exercise.estimatedDurationSeconds,
			hasExtendedMode: exercise.hasExtendedMode,
			content: exercise.content,
			tags: exercise.tags,
			biasTypes: exercise.biasTypes,
			sidebarTips: exercise.sidebarTips,
			glossaryTerms: exercise.glossaryTerms,
			moduleId: exercise.moduleId,
		})
		.from(exercise)
		.where(and(eq(exercise.active, true)));

	// Filter and sort exercises by session order
	const exerciseMap = new Map(exercises.map((e) => [e.id, e]));
	const orderedExercises = exerciseIds
		.map((id) => exerciseMap.get(id))
		.filter((e): e is NonNullable<typeof e> => e !== undefined);

	// Get attempts for this session
	const attempts = await db
		.select({
			id: exerciseAttempt.id,
			exerciseId: exerciseAttempt.exerciseId,
			status: exerciseAttempt.status,
			score: exerciseAttempt.score,
			pointsEarned: exerciseAttempt.pointsEarned,
			response: exerciseAttempt.response,
			aiFeedback: exerciseAttempt.aiFeedback,
			durationSeconds: exerciseAttempt.durationSeconds,
			completedAt: exerciseAttempt.completedAt,
		})
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.sessionId, id));

	// Map attempts by exercise ID
	const attemptsByExercise = new Map(attempts.map((a) => [a.exerciseId, a]));

	return c.json({
		session: {
			...session,
			module: session.moduleId
				? {
						id: session.moduleId,
						name: session.moduleName,
						slug: session.moduleSlug,
					}
				: null,
		},
		exercises: orderedExercises.map((ex) => ({
			...ex,
			attempt: attemptsByExercise.get(ex.id) ?? null,
		})),
	});
}

/**
 * GET /api/exercise-sessions/active - Get active (in_progress) session for resumption
 */
export async function getActiveSession(c: ExerciseSessionsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const queryResult = GetActiveSessionQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: queryResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { moduleId, entryPoint } = queryResult.data;

	// Build where conditions
	const conditions = [
		eq(exerciseSession.userId, user.id),
		eq(exerciseSession.status, "in_progress"),
	];

	if (moduleId) {
		conditions.push(eq(exerciseSession.moduleId, moduleId));
	}
	if (entryPoint) {
		conditions.push(eq(exerciseSession.entryPoint, entryPoint));
	}

	const [session] = await db
		.select({
			id: exerciseSession.id,
			moduleId: exerciseSession.moduleId,
			entryPoint: exerciseSession.entryPoint,
			status: exerciseSession.status,
			exerciseCount: exerciseSession.exerciseCount,
			completedCount: exerciseSession.completedCount,
			currentIndex: exerciseSession.currentIndex,
			exerciseIds: exerciseSession.exerciseIds,
			startedAt: exerciseSession.startedAt,
			lastActivityAt: exerciseSession.lastActivityAt,
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(exerciseSession)
		.leftJoin(module, eq(exerciseSession.moduleId, module.id))
		.where(and(...conditions))
		.orderBy(exerciseSession.lastActivityAt)
		.limit(1);

	if (!session) {
		return c.json({ session: null });
	}

	return c.json({
		session: {
			...session,
			module: session.moduleId
				? {
						id: session.moduleId,
						name: session.moduleName,
						slug: session.moduleSlug,
					}
				: null,
		},
	});
}
