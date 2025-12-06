import type { Context } from "hono";
import { db } from "../../db";
import { appFeedback } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { CreateAppFeedbackSchema } from "../../lib/validations/feedback";
import { isShadowBanned } from "../../middleware/rate-limit";
import {
	calculateSentiment,
	checkSpamPatterns,
	extractDeviceInfo,
	generateReferenceId,
	hashIP,
} from "../../services/feedback";

type FeedbackContext = Context<{ Variables: AuthVariables }>;

/**
 * Get client IP from various headers and connection info.
 */
function getClientIP(c: Context): string {
	const forwarded = c.req.header("x-forwarded-for");
	if (forwarded) {
		const firstIP = forwarded.split(",")[0];
		return firstIP ? firstIP.trim() : "unknown";
	}

	const realIP = c.req.header("x-real-ip");
	if (realIP) {
		return realIP;
	}

	return "unknown";
}

/**
 * POST /api/feedback/app - Create app feedback
 *
 * Creates general app feedback (bug reports, feature requests, etc.).
 * Allows anonymous submissions with optional email.
 */
export async function createAppFeedback(c: FeedbackContext): Promise<Response> {
	const user = c.get("user");
	const clientIP = getClientIP(c);

	// Check shadow ban (by user ID or IP)
	const shadowBanKey = user?.id || clientIP;
	if (isShadowBanned(shadowBanKey)) {
		// Return success but don't actually save (shadow ban behavior)
		return c.json({
			success: true,
			message: "Feedback submitted successfully",
			referenceId: generateReferenceId("AF"),
		});
	}

	// Validate request body
	const bodyResult = CreateAppFeedbackSchema.safeParse(await c.req.json());
	if (!bodyResult.success) {
		return c.json(
			{ error: "Validation failed", details: bodyResult.error.flatten().fieldErrors },
			400
		);
	}

	const {
		type,
		subject,
		message,
		page,
		email,
		priority,
		appVersion,
		platform,
		deviceInfo,
		screenSize,
	} = bodyResult.data;

	// Check for spam in message
	if (checkSpamPatterns(message)) {
		return c.json({ error: "Your feedback could not be submitted. Please try again." }, 400);
	}

	// Check for spam in subject if provided
	if (subject && checkSpamPatterns(subject)) {
		return c.json({ error: "Your feedback could not be submitted. Please try again." }, 400);
	}

	// Generate reference ID
	const referenceId = generateReferenceId("AF");

	// Calculate sentiment score (no rating for app feedback)
	const sentimentScore = calculateSentiment(undefined, message);

	// Extract device info from user agent
	const userAgent = c.req.header("user-agent");
	const extractedDeviceInfo = extractDeviceInfo(
		userAgent,
		deviceInfo?.screenWidth,
		deviceInfo?.screenHeight
	);

	// Hash IP for anonymous submissions
	const ipHash = !user ? await hashIP(clientIP) : null;

	// Insert feedback
	const result = await db
		.insert(appFeedback)
		.values({
			userId: user?.id,
			referenceId,
			type,
			subject,
			message,
			priority: type === "bug_report" ? priority : null,
			page,
			userAgent,
			screenSize,
			deviceInfo: extractedDeviceInfo,
			appVersion,
			platform,
			sentimentScore,
			email: !user ? email : null, // Only store email for anonymous users
			ipHash,
			status: "new",
		})
		.returning({
			id: appFeedback.id,
			referenceId: appFeedback.referenceId,
			type: appFeedback.type,
			createdAt: appFeedback.createdAt,
		});

	const feedback = result[0];
	if (!feedback) {
		return c.json({ error: "Failed to create feedback" }, 500);
	}

	return c.json(
		{
			success: true,
			message: "Feedback submitted successfully. Thank you for helping us improve!",
			data: {
				id: feedback.id,
				referenceId: feedback.referenceId,
				type: feedback.type,
				createdAt: feedback.createdAt,
			},
		},
		201
	);
}
