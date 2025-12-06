import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { exercise, exerciseAttempt, exerciseFeedback } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { CreateExerciseFeedbackSchema } from "../../lib/validations/feedback";
import { isShadowBanned } from "../../middleware/rate-limit";
import {
	calculateSentiment,
	checkSpamPatterns,
	extractDeviceInfo,
	generateReferenceId,
} from "../../services/feedback";

type FeedbackContext = Context<{ Variables: AuthVariables }>;

/**
 * POST /api/feedback/exercise - Create exercise feedback
 *
 * Creates feedback for an exercise. Requires authentication.
 * Multiple feedback entries allowed per exercise (e.g., per attempt).
 */
export async function createExerciseFeedback(c: FeedbackContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Check shadow ban
	if (isShadowBanned(user.id)) {
		// Return success but don't actually save (shadow ban behavior)
		return c.json({
			success: true,
			message: "Feedback submitted successfully",
			referenceId: generateReferenceId("EF"),
		});
	}

	// Validate request body
	const bodyResult = CreateExerciseFeedbackSchema.safeParse(await c.req.json());
	if (!bodyResult.success) {
		return c.json(
			{ error: "Validation failed", details: bodyResult.error.flatten().fieldErrors },
			400
		);
	}

	const { exerciseId, attemptId, rating, feedbackType, comment, appVersion, platform, deviceInfo } =
		bodyResult.data;

	// Check for spam in comment
	if (comment && checkSpamPatterns(comment)) {
		return c.json({ error: "Your feedback could not be submitted. Please try again." }, 400);
	}

	// Verify exercise exists
	const [exerciseData] = await db
		.select({ id: exercise.id })
		.from(exercise)
		.where(eq(exercise.id, exerciseId))
		.limit(1);

	if (!exerciseData) {
		return c.json({ error: "Exercise not found" }, 404);
	}

	// Verify attempt exists and belongs to user (if provided)
	if (attemptId) {
		const [attemptData] = await db
			.select({ id: exerciseAttempt.id, userId: exerciseAttempt.userId })
			.from(exerciseAttempt)
			.where(eq(exerciseAttempt.id, attemptId))
			.limit(1);

		if (!attemptData) {
			return c.json({ error: "Attempt not found" }, 404);
		}

		if (attemptData.userId !== user.id) {
			return c.json({ error: "Attempt does not belong to user" }, 403);
		}
	}

	// Generate reference ID
	const referenceId = generateReferenceId("EF");

	// Calculate sentiment score
	const sentimentScore = calculateSentiment(rating, comment);

	// Extract device info from user agent
	const userAgent = c.req.header("user-agent");
	const extractedDeviceInfo = extractDeviceInfo(
		userAgent,
		deviceInfo?.screenWidth,
		deviceInfo?.screenHeight
	);

	// Insert feedback
	const result = await db
		.insert(exerciseFeedback)
		.values({
			userId: user.id,
			exerciseId,
			attemptId,
			referenceId,
			rating,
			feedbackType,
			comment,
			sentimentScore,
			deviceInfo: extractedDeviceInfo,
			appVersion,
			platform,
			status: "pending",
		})
		.returning({
			id: exerciseFeedback.id,
			referenceId: exerciseFeedback.referenceId,
			rating: exerciseFeedback.rating,
			feedbackType: exerciseFeedback.feedbackType,
			createdAt: exerciseFeedback.createdAt,
		});

	const feedback = result[0];
	if (!feedback) {
		return c.json({ error: "Failed to create feedback" }, 500);
	}

	return c.json(
		{
			success: true,
			message: "Feedback submitted successfully",
			data: {
				id: feedback.id,
				referenceId: feedback.referenceId,
				rating: feedback.rating,
				feedbackType: feedback.feedbackType,
				createdAt: feedback.createdAt,
			},
		},
		201
	);
}
