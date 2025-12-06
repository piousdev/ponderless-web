import { and, eq, gt, inArray } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, exerciseSession, module, subscription } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { CreateExerciseSessionSchema } from "../../lib/validations/exercise-session";

/**
 * Analysis exercise types that require premium subscription
 */
const ANALYSIS_TYPES = ["causal_analysis", "guided_analysis"] as const;

/**
 * Check if a user has an active subscription
 */
async function hasActiveSubscription(userId: string): Promise<boolean> {
	const activeSubscription = await db
		.select({ id: subscription.id })
		.from(subscription)
		.where(
			and(
				eq(subscription.userId, userId),
				eq(subscription.status, "active"),
				gt(subscription.currentPeriodEnd, new Date())
			)
		)
		.limit(1);

	return activeSubscription.length > 0;
}

type ExerciseSessionsContext = Context<{ Variables: AuthVariables }>;

/**
 * POST /api/exercise-sessions - Create a new exercise session
 *
 * Creates a session for a batch of exercises to be completed together.
 * Idempotent: If an in_progress session exists with the same exercises, returns that instead.
 */
export async function createExerciseSession(c: ExerciseSessionsContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = CreateExerciseSessionSchema.safeParse(await c.req.json());
	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid request body",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { exerciseIds, entryPoint, moduleId, dailyAssignmentId } = parseResult.data;

	// Verify all exercises exist and are active
	const foundExercises = await db
		.select({
			id: exercise.id,
			moduleId: exercise.moduleId,
			points: exercise.points,
			exerciseType: exercise.exerciseType,
		})
		.from(exercise)
		.where(and(inArray(exercise.id, exerciseIds), eq(exercise.active, true)));

	if (foundExercises.length !== exerciseIds.length) {
		const foundIds = new Set(foundExercises.map((e) => e.id));
		const missingIds = exerciseIds.filter((id) => !foundIds.has(id));
		return c.json(
			{
				error: "Some exercises not found or inactive",
				missingIds,
			},
			404
		);
	}

	// Check if any exercise is an analysis type (premium feature)
	const hasAnalysisExercise = foundExercises.some((ex) =>
		ANALYSIS_TYPES.includes(ex.exerciseType as (typeof ANALYSIS_TYPES)[number])
	);

	if (hasAnalysisExercise) {
		const isPremium = await hasActiveSubscription(user.id);
		if (!isPremium) {
			return c.json(
				{
					error: "Subscription required",
					code: "SUBSCRIPTION_REQUIRED",
					message: "An active subscription is required to access analysis exercises",
				},
				403
			);
		}
	}

	// Verify module exists if provided
	if (moduleId) {
		const [foundModule] = await db
			.select({ id: module.id })
			.from(module)
			.where(eq(module.id, moduleId))
			.limit(1);

		if (!foundModule) {
			return c.json({ error: "Module not found" }, 404);
		}
	}

	// Check for existing in_progress session with same exercises (idempotency)
	const [existingSession] = await db
		.select({
			id: exerciseSession.id,
			exerciseIds: exerciseSession.exerciseIds,
			currentIndex: exerciseSession.currentIndex,
			completedCount: exerciseSession.completedCount,
			status: exerciseSession.status,
			startedAt: exerciseSession.startedAt,
		})
		.from(exerciseSession)
		.where(
			and(
				eq(exerciseSession.userId, user.id),
				eq(exerciseSession.status, "in_progress"),
				moduleId ? eq(exerciseSession.moduleId, moduleId) : undefined
			)
		)
		.limit(1);

	// If existing session has same exercises, return it
	if (existingSession) {
		const existingIds = existingSession.exerciseIds as string[];
		const sameExercises =
			existingIds.length === exerciseIds.length &&
			existingIds.every((id, i) => id === exerciseIds[i]);

		if (sameExercises) {
			return c.json({
				success: true,
				session: existingSession,
				resumed: true,
			});
		}
	}

	// Calculate max points for the session
	const totalMaxPoints = foundExercises.reduce((sum, ex) => sum + (ex.points ?? 10), 0);

	// Create new session
	const [newSession] = await db
		.insert(exerciseSession)
		.values({
			userId: user.id,
			moduleId: moduleId ?? null,
			entryPoint,
			status: "in_progress",
			exerciseCount: exerciseIds.length,
			completedCount: 0,
			currentIndex: 0,
			exerciseIds,
			startedAt: new Date(),
			lastActivityAt: new Date(),
			totalPausedSeconds: 0,
			hintsUsedTotal: 0,
			totalMaxPoints,
			dailyAssignmentId: dailyAssignmentId ?? null,
		})
		.returning({
			id: exerciseSession.id,
			moduleId: exerciseSession.moduleId,
			entryPoint: exerciseSession.entryPoint,
			status: exerciseSession.status,
			exerciseCount: exerciseSession.exerciseCount,
			completedCount: exerciseSession.completedCount,
			currentIndex: exerciseSession.currentIndex,
			exerciseIds: exerciseSession.exerciseIds,
			startedAt: exerciseSession.startedAt,
			totalMaxPoints: exerciseSession.totalMaxPoints,
		});

	return c.json(
		{
			success: true,
			session: newSession,
			resumed: false,
		},
		201
	);
}
