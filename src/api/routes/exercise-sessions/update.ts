import { and, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exerciseAttempt, exerciseSession } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	ExerciseSessionIdParamSchema,
	UpdateExerciseSessionSchema,
} from "../../lib/validations/exercise-session";

type ExerciseSessionsContext = Context<{ Variables: AuthVariables }>;

/**
 * Valid status transitions for exercise sessions
 */
const VALID_TRANSITIONS: Record<string, string[]> = {
	in_progress: ["reviewing", "completed", "abandoned"],
	reviewing: ["completed", "abandoned"],
	// completed and abandoned are terminal states
};

/**
 * PATCH /api/exercise-sessions/:id - Update an exercise session
 *
 * Supports:
 * - Progress updates (currentIndex, completedCount)
 * - Status transitions (in_progress -> reviewing -> completed)
 * - Timing updates (paused time tracking)
 * - Score aggregation on completion
 */
export async function updateExerciseSession(c: ExerciseSessionsContext): Promise<Response> {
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

	const bodyResult = UpdateExerciseSessionSchema.safeParse(await c.req.json());
	if (!bodyResult.success) {
		return c.json(
			{
				error: "Invalid request body",
				details: bodyResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = paramResult.data;
	const updateData = bodyResult.data;

	// Find the session
	const [session] = await db
		.select({
			id: exerciseSession.id,
			userId: exerciseSession.userId,
			status: exerciseSession.status,
			exerciseCount: exerciseSession.exerciseCount,
			startedAt: exerciseSession.startedAt,
			totalPausedSeconds: exerciseSession.totalPausedSeconds,
		})
		.from(exerciseSession)
		.where(and(eq(exerciseSession.id, id), eq(exerciseSession.userId, user.id)))
		.limit(1);

	if (!session) {
		return c.json({ error: "Session not found" }, 404);
	}

	// Validate status transition if changing status
	if (updateData.status) {
		const validNextStates = VALID_TRANSITIONS[session.status] ?? [];
		if (!validNextStates.includes(updateData.status)) {
			return c.json(
				{
					error: "Invalid status transition",
					details: `Cannot transition from '${session.status}' to '${updateData.status}'`,
				},
				409
			);
		}
	}

	// Build update values
	const updateValues: Record<string, unknown> = {
		lastActivityAt: new Date(),
		updatedAt: new Date(),
	};

	// Progress updates
	if (updateData.currentIndex !== undefined) {
		if (updateData.currentIndex >= session.exerciseCount) {
			return c.json(
				{
					error: "Invalid currentIndex",
					details: `Index ${updateData.currentIndex} exceeds exercise count ${session.exerciseCount}`,
				},
				400
			);
		}
		updateValues.currentIndex = updateData.currentIndex;
	}

	if (updateData.completedCount !== undefined) {
		if (updateData.completedCount > session.exerciseCount) {
			return c.json(
				{
					error: "Invalid completedCount",
					details: `Count ${updateData.completedCount} exceeds exercise count ${session.exerciseCount}`,
				},
				400
			);
		}
		updateValues.completedCount = updateData.completedCount;
	}

	// Timing updates
	if (updateData.totalPausedSeconds !== undefined) {
		updateValues.totalPausedSeconds = updateData.totalPausedSeconds;
	}

	// Score updates
	if (updateData.hintsUsedTotal !== undefined) {
		updateValues.hintsUsedTotal = updateData.hintsUsedTotal;
	}

	// Handle status changes
	if (updateData.status) {
		updateValues.status = updateData.status;

		if (updateData.status === "completed" || updateData.status === "abandoned") {
			updateValues.completedAt = new Date();

			// Calculate total duration
			const durationMs = Date.now() - new Date(session.startedAt).getTime();
			const pausedSeconds = updateData.totalPausedSeconds ?? session.totalPausedSeconds ?? 0;
			updateValues.totalDurationSeconds = Math.floor(durationMs / 1000) - pausedSeconds;
		}

		// On completion, aggregate scores from attempts
		if (updateData.status === "completed") {
			const aggregatedScores = await aggregateSessionScores(id);
			updateValues.totalScore = aggregatedScores.totalScore;
			updateValues.totalPointsEarned = aggregatedScores.totalPointsEarned;
			updateValues.hintsUsedTotal = aggregatedScores.hintsUsedTotal;
		}
	}

	// Manual score overrides (for custom calculations)
	if (updateData.totalScore !== undefined) {
		updateValues.totalScore = updateData.totalScore;
	}
	if (updateData.totalPointsEarned !== undefined) {
		updateValues.totalPointsEarned = updateData.totalPointsEarned;
	}
	if (updateData.totalMaxPoints !== undefined) {
		updateValues.totalMaxPoints = updateData.totalMaxPoints;
	}

	// Update the session
	const [updatedSession] = await db
		.update(exerciseSession)
		.set(updateValues)
		.where(eq(exerciseSession.id, id))
		.returning({
			id: exerciseSession.id,
			moduleId: exerciseSession.moduleId,
			entryPoint: exerciseSession.entryPoint,
			status: exerciseSession.status,
			exerciseCount: exerciseSession.exerciseCount,
			completedCount: exerciseSession.completedCount,
			currentIndex: exerciseSession.currentIndex,
			startedAt: exerciseSession.startedAt,
			completedAt: exerciseSession.completedAt,
			lastActivityAt: exerciseSession.lastActivityAt,
			totalDurationSeconds: exerciseSession.totalDurationSeconds,
			totalPausedSeconds: exerciseSession.totalPausedSeconds,
			totalScore: exerciseSession.totalScore,
			totalPointsEarned: exerciseSession.totalPointsEarned,
			totalMaxPoints: exerciseSession.totalMaxPoints,
			hintsUsedTotal: exerciseSession.hintsUsedTotal,
		});

	return c.json({
		success: true,
		session: updatedSession,
	});
}

/**
 * Aggregate scores from all attempts in a session
 */
async function aggregateSessionScores(
	sessionId: string
): Promise<{ totalScore: number; totalPointsEarned: number; hintsUsedTotal: number }> {
	const [result] = await db
		.select({
			avgScore: sql<number>`coalesce(avg(${exerciseAttempt.score}), 0)`,
			totalPoints: sql<number>`coalesce(sum(${exerciseAttempt.pointsEarned}), 0)`,
			hintsUsed: sql<number>`coalesce(sum((${exerciseAttempt.response}->>'hintsUsed')::int), 0)`,
		})
		.from(exerciseAttempt)
		.where(and(eq(exerciseAttempt.sessionId, sessionId), eq(exerciseAttempt.status, "completed")));

	return {
		totalScore: Math.round(result?.avgScore ?? 0),
		totalPointsEarned: result?.totalPoints ?? 0,
		hintsUsedTotal: result?.hintsUsed ?? 0,
	};
}
