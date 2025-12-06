import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, exerciseAttempt, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { AttemptIdParamSchema } from "../../lib/validations/progress";

type AttemptsContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/attempts/:id - Get a single attempt with full details
 */
export async function getAttempt(c: AttemptsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = AttemptIdParamSchema.safeParse({ id: c.req.param("id") });
	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid attempt ID",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = parseResult.data;

	const [attempt] = await db
		.select({
			// Attempt fields
			id: exerciseAttempt.id,
			exerciseId: exerciseAttempt.exerciseId,
			moduleId: exerciseAttempt.moduleId,
			dailyAssignmentId: exerciseAttempt.dailyAssignmentId,
			sessionId: exerciseAttempt.sessionId,
			attemptNumber: exerciseAttempt.attemptNumber,
			exerciseLevel: exerciseAttempt.exerciseLevel,
			exerciseDifficultyScore: exerciseAttempt.exerciseDifficultyScore,
			startedAt: exerciseAttempt.startedAt,
			completedAt: exerciseAttempt.completedAt,
			durationSeconds: exerciseAttempt.durationSeconds,
			response: exerciseAttempt.response,
			score: exerciseAttempt.score,
			pointsEarned: exerciseAttempt.pointsEarned,
			maxPoints: exerciseAttempt.maxPoints,
			aiFeedback: exerciseAttempt.aiFeedback,
			status: exerciseAttempt.status,
			deviceType: exerciseAttempt.deviceType,
			platform: exerciseAttempt.platform,
			createdAt: exerciseAttempt.createdAt,
			// Exercise info
			exerciseTitle: exercise.title,
			exerciseSlug: exercise.slug,
			exerciseType: exercise.exerciseType,
			exerciseInstructions: exercise.instructions,
			exerciseContent: exercise.content,
			exercisePoints: exercise.points,
			// Module info
			moduleSlug: module.slug,
			moduleName: module.name,
		})
		.from(exerciseAttempt)
		.innerJoin(exercise, eq(exerciseAttempt.exerciseId, exercise.id))
		.innerJoin(module, eq(exerciseAttempt.moduleId, module.id))
		.where(and(eq(exerciseAttempt.id, id), eq(exerciseAttempt.userId, user.id)))
		.limit(1);

	if (!attempt) {
		return c.json({ error: "Attempt not found" }, 404);
	}

	return c.json({
		success: true,
		attempt: {
			id: attempt.id,
			exerciseId: attempt.exerciseId,
			moduleId: attempt.moduleId,
			dailyAssignmentId: attempt.dailyAssignmentId,
			sessionId: attempt.sessionId,
			attemptNumber: attempt.attemptNumber,
			exerciseLevel: attempt.exerciseLevel,
			exerciseDifficultyScore: attempt.exerciseDifficultyScore,
			startedAt: attempt.startedAt,
			completedAt: attempt.completedAt,
			durationSeconds: attempt.durationSeconds,
			response: attempt.response,
			score: attempt.score,
			pointsEarned: attempt.pointsEarned,
			maxPoints: attempt.maxPoints,
			aiFeedback: attempt.aiFeedback,
			status: attempt.status,
			deviceType: attempt.deviceType,
			platform: attempt.platform,
			createdAt: attempt.createdAt,
			exercise: {
				title: attempt.exerciseTitle,
				slug: attempt.exerciseSlug,
				type: attempt.exerciseType,
				instructions: attempt.exerciseInstructions,
				content: attempt.exerciseContent,
				points: attempt.exercisePoints,
			},
			module: {
				slug: attempt.moduleSlug,
				name: attempt.moduleName,
			},
		},
	});
}
