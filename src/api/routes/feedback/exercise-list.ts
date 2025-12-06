import { and, count, desc, eq, isNull } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, exerciseFeedback } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ListExerciseFeedbackQuerySchema } from "../../lib/validations/feedback";

type FeedbackContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/feedback/exercise - List user's exercise feedback
 *
 * Lists all exercise feedback submitted by the authenticated user.
 * Supports pagination and filtering by exercise.
 */
export async function listExerciseFeedback(c: FeedbackContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate query parameters
	const queryResult = ListExerciseFeedbackQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { page, limit, exerciseId, rating, feedbackType } = queryResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [eq(exerciseFeedback.userId, user.id), isNull(exerciseFeedback.deletedAt)];

	if (exerciseId) {
		conditions.push(eq(exerciseFeedback.exerciseId, exerciseId));
	}

	if (rating) {
		conditions.push(eq(exerciseFeedback.rating, rating));
	}

	if (feedbackType) {
		conditions.push(eq(exerciseFeedback.feedbackType, feedbackType));
	}

	// Query feedback with exercise info
	const feedbackList = await db
		.select({
			id: exerciseFeedback.id,
			referenceId: exerciseFeedback.referenceId,
			exerciseId: exerciseFeedback.exerciseId,
			exerciseTitle: exercise.title,
			attemptId: exerciseFeedback.attemptId,
			rating: exerciseFeedback.rating,
			feedbackType: exerciseFeedback.feedbackType,
			comment: exerciseFeedback.comment,
			status: exerciseFeedback.status,
			createdAt: exerciseFeedback.createdAt,
		})
		.from(exerciseFeedback)
		.leftJoin(exercise, eq(exerciseFeedback.exerciseId, exercise.id))
		.where(and(...conditions))
		.orderBy(desc(exerciseFeedback.createdAt))
		.limit(limit)
		.offset(offset);

	// Get total count for pagination
	const [countResult] = await db
		.select({ total: count() })
		.from(exerciseFeedback)
		.where(and(...conditions));

	const totalCount = countResult?.total ?? 0;
	const totalPages = Math.ceil(totalCount / limit);
	const hasMore = page < totalPages;

	return c.json({
		success: true,
		data: feedbackList.map((f) => ({
			id: f.id,
			referenceId: f.referenceId,
			exercise: {
				id: f.exerciseId,
				title: f.exerciseTitle,
			},
			attemptId: f.attemptId,
			rating: f.rating,
			feedbackType: f.feedbackType,
			comment: f.comment,
			status: f.status,
			createdAt: f.createdAt,
		})),
		pagination: {
			page,
			limit,
			total: totalCount,
			totalPages,
			hasMore,
		},
	});
}
