import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyActivity } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ActivityDateParamSchema } from "../../lib/validations/progress";

type ActivityContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/activity/:date - Get activity for a specific date
 *
 * Date format: YYYY-MM-DD
 */
export async function getActivityByDate(c: ActivityContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = ActivityDateParamSchema.safeParse({ date: c.req.param("date") });
	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid date format",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { date } = parseResult.data;

	// Validate date is not in the future
	const requestedDate = new Date(date);
	const today = new Date();
	today.setHours(0, 0, 0, 0);

	if (requestedDate > today) {
		return c.json({ error: "Cannot get activity for future dates" }, 400);
	}

	// Get activity for the date
	const [activity] = await db
		.select({
			id: dailyActivity.id,
			activityDate: dailyActivity.activityDate,
			uniqueExercisesCompleted: dailyActivity.uniqueExercisesCompleted,
			repetitionsUsed: dailyActivity.repetitionsUsed,
			completedExerciseIds: dailyActivity.completedExerciseIds,
			dailyFeaturedCompleted: dailyActivity.dailyFeaturedCompleted,
			dailyFeaturedCompletedAt: dailyActivity.dailyFeaturedCompletedAt,
			streakTokenEarned: dailyActivity.streakTokenEarned,
			totalTimeSeconds: dailyActivity.totalTimeSeconds,
			createdAt: dailyActivity.createdAt,
			updatedAt: dailyActivity.updatedAt,
		})
		.from(dailyActivity)
		.where(and(eq(dailyActivity.userId, user.id), eq(dailyActivity.activityDate, date)))
		.limit(1);

	// Return empty activity if not found
	if (!activity) {
		return c.json({
			success: true,
			date,
			activity: {
				id: null,
				activityDate: date,
				uniqueExercisesCompleted: 0,
				repetitionsUsed: 0,
				completedExerciseIds: [],
				dailyFeaturedCompleted: false,
				dailyFeaturedCompletedAt: null,
				streakTokenEarned: false,
				totalTimeSeconds: 0,
				createdAt: null,
				updatedAt: null,
			},
		});
	}

	return c.json({
		success: true,
		date,
		activity,
	});
}
