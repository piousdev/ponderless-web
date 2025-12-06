import { and, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import {
	dailyActivity,
	dailyAssignment,
	exercise,
	exerciseAttempt,
	moduleProgress,
} from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { AttemptIdParamSchema, UpdateAttemptSchema } from "../../lib/validations/progress";

type AttemptsContext = Context<{ Variables: AuthVariables }>;

/**
 * PATCH /api/attempts/:id - Update an attempt
 *
 * Supports:
 * - Updating response (partial progress)
 * - Changing status to completed/skipped/abandoned
 * - Auto-calculates score for completions
 */
export async function updateAttempt(c: AttemptsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const paramResult = AttemptIdParamSchema.safeParse({ id: c.req.param("id") });
	if (!paramResult.success) {
		return c.json(
			{
				error: "Invalid attempt ID",
				details: paramResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const bodyResult = UpdateAttemptSchema.safeParse(await c.req.json());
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
	const { response, status } = bodyResult.data;

	// Find the attempt
	const [attempt] = await db
		.select({
			id: exerciseAttempt.id,
			userId: exerciseAttempt.userId,
			exerciseId: exerciseAttempt.exerciseId,
			moduleId: exerciseAttempt.moduleId,
			dailyAssignmentId: exerciseAttempt.dailyAssignmentId,
			status: exerciseAttempt.status,
			startedAt: exerciseAttempt.startedAt,
			maxPoints: exerciseAttempt.maxPoints,
			response: exerciseAttempt.response,
		})
		.from(exerciseAttempt)
		.where(and(eq(exerciseAttempt.id, id), eq(exerciseAttempt.userId, user.id)))
		.limit(1);

	if (!attempt) {
		return c.json({ error: "Attempt not found" }, 404);
	}

	// Validate state transitions
	if (attempt.status !== "in_progress") {
		return c.json(
			{
				error: "Cannot update attempt",
				details: `Attempt is already ${attempt.status}`,
			},
			409
		);
	}

	// Build update values
	const updateValues: Record<string, unknown> = {};

	// Merge response if provided
	if (response) {
		updateValues.response = {
			...(attempt.response ?? {}),
			...response,
		};
	}

	// Handle status changes
	if (status) {
		updateValues.status = status;
		updateValues.completedAt = new Date();

		const durationSeconds = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
		updateValues.durationSeconds = durationSeconds;

		// Calculate score if completing
		if (status === "completed") {
			const calculatedScore = await calculateScore(
				attempt.exerciseId,
				response ?? (attempt.response as Record<string, unknown>) ?? {}
			);
			updateValues.score = calculatedScore.score;
			updateValues.pointsEarned = Math.round(
				((attempt.maxPoints ?? 10) * calculatedScore.score) / 100
			);
		} else if (status === "skipped") {
			updateValues.score = 0;
			updateValues.pointsEarned = 0;
			if (response) {
				updateValues.response = { ...response, skipped: true };
			} else {
				updateValues.response = { skipped: true };
			}
		}
	}

	// Update the attempt
	const [updatedAttempt] = await db
		.update(exerciseAttempt)
		.set(updateValues)
		.where(eq(exerciseAttempt.id, id))
		.returning({
			id: exerciseAttempt.id,
			exerciseId: exerciseAttempt.exerciseId,
			moduleId: exerciseAttempt.moduleId,
			status: exerciseAttempt.status,
			response: exerciseAttempt.response,
			score: exerciseAttempt.score,
			pointsEarned: exerciseAttempt.pointsEarned,
			durationSeconds: exerciseAttempt.durationSeconds,
			completedAt: exerciseAttempt.completedAt,
		});

	// Update related records if completed/skipped
	if ((status === "completed" || status === "skipped") && updatedAttempt) {
		await updateRelatedRecords(
			user.id,
			attempt.exerciseId,
			attempt.moduleId,
			attempt.dailyAssignmentId,
			updatedAttempt.durationSeconds ?? 0,
			status
		);
	}

	return c.json({
		success: true,
		attempt: updatedAttempt,
	});
}

/**
 * Calculate score based on exercise type and response
 */
async function calculateScore(
	exerciseId: string,
	response: Record<string, unknown>
): Promise<{ score: number; feedback?: string }> {
	// Get exercise details for scoring
	const [ex] = await db
		.select({
			exerciseType: exercise.exerciseType,
			content: exercise.content,
			scoringType: exercise.scoringType,
		})
		.from(exercise)
		.where(eq(exercise.id, exerciseId))
		.limit(1);

	if (!ex) {
		return { score: 0 };
	}

	const content = ex.content as Record<string, unknown> | null;

	switch (ex.exerciseType) {
		case "multiple_choice": {
			const selectedId = response.selectedOptionId as string | undefined;
			const options = content?.options as Array<{ id: string; isCorrect?: boolean }> | undefined;

			if (!selectedId || !options) {
				return { score: 0 };
			}

			const selectedOption = options.find((o) => o.id === selectedId);
			return { score: selectedOption?.isCorrect ? 100 : 0 };
		}

		case "ranking": {
			const orderedIds = response.orderedItemIds as string[] | undefined;
			const items = content?.items as Array<{ id: string; correctOrder?: number }> | undefined;

			if (!orderedIds || !items) {
				return { score: 0 };
			}

			// Calculate partial credit based on correct positions
			let correctCount = 0;
			for (let i = 0; i < orderedIds.length; i++) {
				const item = items.find((it) => it.id === orderedIds[i]);
				if (item && item.correctOrder === i + 1) {
					correctCount++;
				}
			}

			return { score: Math.round((correctCount / items.length) * 100) };
		}

		case "matching": {
			const matches = response.matches as Array<{ leftId: string; rightId: string }> | undefined;
			const pairs = content?.pairs as Array<{ left: string; right: string }> | undefined;

			if (!matches || !pairs) {
				return { score: 0 };
			}

			// For matching, we'd need to store IDs - simplified scoring here
			// In practice, you'd compare matches against correct pairs
			return { score: 50 }; // Placeholder - needs actual matching logic
		}

		case "open_ended":
		case "scenario":
		case "reflection":
			// These require AI evaluation - return pending score
			// The actual AI scoring would be done asynchronously
			return { score: 70 }; // Default pending score

		case "timed_decision": {
			const decisionMadeAt = response.decisionMadeAt as number | undefined;
			const timeLimit = (content?.timeLimitSeconds as number) ?? 30;

			if (!decisionMadeAt) {
				return { score: 0 };
			}

			// Score based on decision time vs limit
			const ratio = decisionMadeAt / (timeLimit * 1000);
			if (ratio <= 0.5) return { score: 100 };
			if (ratio <= 0.75) return { score: 80 };
			if (ratio <= 1) return { score: 60 };
			return { score: 40 };
		}

		default:
			return { score: 0 };
	}
}

/**
 * Update daily activity, module progress, and assignment status
 */
async function updateRelatedRecords(
	userId: string,
	exerciseId: string,
	moduleId: string,
	assignmentId: string | null,
	durationSeconds: number,
	status: "completed" | "skipped"
): Promise<void> {
	const today = new Date().toISOString().split("T")[0] as string;

	// Upsert daily activity
	await db
		.insert(dailyActivity)
		.values({
			userId,
			activityDate: today,
			uniqueExercisesCompleted: status === "completed" ? 1 : 0,
			completedExerciseIds: status === "completed" ? [exerciseId] : [],
			totalTimeSeconds: durationSeconds,
		})
		.onConflictDoUpdate({
			target: [dailyActivity.userId, dailyActivity.activityDate],
			set: {
				uniqueExercisesCompleted:
					status === "completed"
						? sql`${dailyActivity.uniqueExercisesCompleted} + 1`
						: dailyActivity.uniqueExercisesCompleted,
				completedExerciseIds:
					status === "completed"
						? sql`${dailyActivity.completedExerciseIds} || ${JSON.stringify([exerciseId])}::jsonb`
						: dailyActivity.completedExerciseIds,
				totalTimeSeconds: sql`${dailyActivity.totalTimeSeconds} + ${durationSeconds}`,
				updatedAt: new Date(),
			},
		});

	// Update module progress
	if (status === "completed") {
		await db
			.insert(moduleProgress)
			.values({
				userId,
				moduleId,
				exercisesCompleted: 1,
				totalDurationSeconds: durationSeconds,
				status: "in_progress",
				startedAt: new Date(),
				lastActivityAt: new Date(),
			})
			.onConflictDoUpdate({
				target: [moduleProgress.userId, moduleProgress.moduleId],
				set: {
					exercisesCompleted: sql`${moduleProgress.exercisesCompleted} + 1`,
					totalDurationSeconds: sql`${moduleProgress.totalDurationSeconds} + ${durationSeconds}`,
					lastActivityAt: new Date(),
					updatedAt: new Date(),
				},
			});
	}

	// Update assignment if provided
	if (assignmentId) {
		await db
			.update(dailyAssignment)
			.set({
				status: status === "completed" ? "completed" : "skipped",
				completedAt: new Date(),
			})
			.where(eq(dailyAssignment.id, assignmentId));
	}
}
