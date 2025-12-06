import { and, count, desc, eq, isNull } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { appFeedback } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ListAppFeedbackQuerySchema } from "../../lib/validations/feedback";

type FeedbackContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/feedback/app - List user's app feedback
 *
 * Lists all app feedback submitted by the authenticated user.
 * Supports pagination and filtering by type/status.
 * Requires authentication.
 */
export async function listAppFeedback(c: FeedbackContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate query parameters
	const queryResult = ListAppFeedbackQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { page, limit, type, status } = queryResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [eq(appFeedback.userId, user.id), isNull(appFeedback.deletedAt)];

	if (type) {
		conditions.push(eq(appFeedback.type, type));
	}

	if (status) {
		conditions.push(eq(appFeedback.status, status));
	}

	// Query feedback
	const feedbackList = await db
		.select({
			id: appFeedback.id,
			referenceId: appFeedback.referenceId,
			type: appFeedback.type,
			subject: appFeedback.subject,
			message: appFeedback.message,
			priority: appFeedback.priority,
			page: appFeedback.page,
			status: appFeedback.status,
			resolvedAt: appFeedback.resolvedAt,
			resolutionNotes: appFeedback.resolutionNotes,
			createdAt: appFeedback.createdAt,
		})
		.from(appFeedback)
		.where(and(...conditions))
		.orderBy(desc(appFeedback.createdAt))
		.limit(limit)
		.offset(offset);

	// Get total count for pagination
	const [countResult] = await db
		.select({ total: count() })
		.from(appFeedback)
		.where(and(...conditions));

	const totalCount = countResult?.total ?? 0;
	const totalPages = Math.ceil(totalCount / limit);
	const hasMore = page < totalPages;

	return c.json({
		success: true,
		data: feedbackList.map((f) => ({
			id: f.id,
			referenceId: f.referenceId,
			type: f.type,
			subject: f.subject,
			message: f.message,
			priority: f.priority,
			page: f.page,
			status: f.status,
			resolution: f.resolvedAt
				? {
						resolvedAt: f.resolvedAt,
						notes: f.resolutionNotes,
					}
				: null,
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
