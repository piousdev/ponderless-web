import { and, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyAssignment, exercise, exerciseAttempt } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { CreateAttemptSchema } from "../../lib/validations/progress";

type AttemptsContext = Context<{ Variables: AuthVariables }>;

/**
 * POST /api/attempts - Start a new exercise attempt
 *
 * Idempotent: If an in_progress attempt exists for the same exercise, returns that instead.
 */
export async function createAttempt(c: AttemptsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = CreateAttemptSchema.safeParse(await c.req.json());
	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid request body",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { exerciseId, assignmentId, deviceType, platform } = parseResult.data;

	// Verify exercise exists and is active
	const [foundExercise] = await db
		.select({
			id: exercise.id,
			moduleId: exercise.moduleId,
			level: exercise.level,
			difficultyScore: exercise.difficultyScore,
			points: exercise.points,
		})
		.from(exercise)
		.where(and(eq(exercise.id, exerciseId), eq(exercise.active, true)))
		.limit(1);

	if (!foundExercise) {
		return c.json({ error: "Exercise not found" }, 404);
	}

	// Verify assignment if provided
	if (assignmentId) {
		const [foundAssignment] = await db
			.select({ id: dailyAssignment.id })
			.from(dailyAssignment)
			.where(
				and(
					eq(dailyAssignment.id, assignmentId),
					eq(dailyAssignment.userId, user.id),
					eq(dailyAssignment.exerciseId, exerciseId)
				)
			)
			.limit(1);

		if (!foundAssignment) {
			return c.json({ error: "Assignment not found or does not match exercise" }, 404);
		}
	}

	// Check for existing in_progress attempt (idempotency)
	const [existingAttempt] = await db
		.select({
			id: exerciseAttempt.id,
			startedAt: exerciseAttempt.startedAt,
			status: exerciseAttempt.status,
		})
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, user.id),
				eq(exerciseAttempt.exerciseId, exerciseId),
				eq(exerciseAttempt.status, "in_progress")
			)
		)
		.limit(1);

	if (existingAttempt) {
		return c.json({
			success: true,
			attempt: existingAttempt,
			resumed: true,
		});
	}

	// Get today's date for activity tracking
	const today = new Date().toISOString().split("T")[0];

	// Count existing attempts for this exercise today (for attemptNumber)
	const [attemptCount] = await db
		.select({
			count: sql<number>`cast(count(*) as int)`,
		})
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, user.id),
				eq(exerciseAttempt.exerciseId, exerciseId),
				sql`date(${exerciseAttempt.createdAt}) = ${today}`
			)
		);

	const attemptNumber = (attemptCount?.count ?? 0) + 1;

	// Create new attempt
	const [newAttempt] = await db
		.insert(exerciseAttempt)
		.values({
			userId: user.id,
			exerciseId: foundExercise.id,
			moduleId: foundExercise.moduleId,
			dailyAssignmentId: assignmentId ?? null,
			attemptNumber,
			exerciseLevel: foundExercise.level,
			exerciseDifficultyScore: foundExercise.difficultyScore,
			startedAt: new Date(),
			status: "in_progress",
			maxPoints: foundExercise.points,
			deviceType: deviceType ?? null,
			platform: platform ?? null,
		})
		.returning({
			id: exerciseAttempt.id,
			exerciseId: exerciseAttempt.exerciseId,
			moduleId: exerciseAttempt.moduleId,
			attemptNumber: exerciseAttempt.attemptNumber,
			startedAt: exerciseAttempt.startedAt,
			status: exerciseAttempt.status,
		});

	return c.json(
		{
			success: true,
			attempt: newAttempt,
			resumed: false,
		},
		201
	);
}
