import { desc, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyActivity } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ListActivityQuerySchema } from "../../lib/validations/progress";

type ActivityContext = Context<{ Variables: AuthVariables }>;

/**
 * GET /api/activity - List activity history with pagination
 */
export async function listActivity(c: ActivityContext): Promise<Response> {
	const user = c.get("user");
	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = ListActivityQuerySchema.safeParse(c.req.query());
	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit } = parseResult.data;
	const offset = (page - 1) * limit;

	// Get total count
	const [countResult] = await db
		.select({ count: sql<number>`cast(count(*) as int)` })
		.from(dailyActivity)
		.where(eq(dailyActivity.userId, user.id));

	const total = countResult?.count ?? 0;
	const totalPages = Math.ceil(total / limit);

	// Get activity history
	const activities = await db
		.select({
			id: dailyActivity.id,
			activityDate: dailyActivity.activityDate,
			uniqueExercisesCompleted: dailyActivity.uniqueExercisesCompleted,
			repetitionsUsed: dailyActivity.repetitionsUsed,
			completedExerciseIds: dailyActivity.completedExerciseIds,
			dailyFeaturedCompleted: dailyActivity.dailyFeaturedCompleted,
			streakTokenEarned: dailyActivity.streakTokenEarned,
			totalTimeSeconds: dailyActivity.totalTimeSeconds,
		})
		.from(dailyActivity)
		.where(eq(dailyActivity.userId, user.id))
		.orderBy(desc(dailyActivity.activityDate))
		.limit(limit)
		.offset(offset);

	// Calculate summary for the returned page
	const totalExercises = activities.reduce((sum, a) => sum + a.uniqueExercisesCompleted, 0);
	const totalTime = activities.reduce((sum, a) => sum + a.totalTimeSeconds, 0);
	const activeDays = activities.filter((a) => a.uniqueExercisesCompleted > 0).length;

	return c.json({
		success: true,
		activities,
		pagination: {
			page,
			limit,
			total,
			totalPages,
			hasMore: page < totalPages,
		},
		pageSummary: {
			totalExercises,
			totalTimeSeconds: totalTime,
			activeDays,
			averageExercisesPerDay:
				activities.length > 0 ? Math.round((totalExercises / activities.length) * 10) / 10 : 0,
		},
	});
}
