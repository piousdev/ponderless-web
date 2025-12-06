import { and, eq, gte, lte } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyActivity, userProfile } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	formatDurationForLocale,
	formatShortDate,
	getLocaleFromContext,
} from "../../lib/utils/date-formatter";
import { StreakCalendarQuerySchema } from "../../lib/validations/streak";
import type { BillingVariables } from "../../middleware/billing";

type StreakContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/streaks/calendar - Get completion data for heatmap visualization.
 */
export async function getStreakCalendar(c: StreakContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate query params
	const queryResult = StreakCalendarQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { year, month, format } = queryResult.data;
	const formatHuman = format === "human";

	// Calculate date range for the month
	const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
	const lastDay = new Date(year, month, 0).getDate();
	const endDate = `${year}-${String(month).padStart(2, "0")}-${lastDay}`;

	// Get user's locale if formatting
	let locale = "en";
	if (formatHuman) {
		const [profile] = await db
			.select({ locale: userProfile.locale })
			.from(userProfile)
			.where(eq(userProfile.userId, user.id))
			.limit(1);
		locale = getLocaleFromContext(c, profile?.locale);
	}

	// Get daily activity for the month
	const activities = await db
		.select({
			date: dailyActivity.activityDate,
			uniqueExercisesCompleted: dailyActivity.uniqueExercisesCompleted,
			totalTimeSeconds: dailyActivity.totalTimeSeconds,
			dailyFeaturedCompleted: dailyActivity.dailyFeaturedCompleted,
			streakTokenEarned: dailyActivity.streakTokenEarned,
		})
		.from(dailyActivity)
		.where(
			and(
				eq(dailyActivity.userId, user.id),
				gte(dailyActivity.activityDate, startDate),
				lte(dailyActivity.activityDate, endDate)
			)
		)
		.orderBy(dailyActivity.activityDate);

	// Create a map for quick lookup
	const activityMap = new Map(activities.map((a) => [a.date, a]));

	// Generate all days in the month
	const days: Array<Record<string, unknown>> = [];

	for (let day = 1; day <= lastDay; day++) {
		const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
		const activity = activityMap.get(dateStr);

		const dayData: Record<string, unknown> = {
			date: dateStr,
			completed: (activity?.uniqueExercisesCompleted ?? 0) > 0,
			exerciseCount: activity?.uniqueExercisesCompleted ?? 0,
			totalTimeSeconds: activity?.totalTimeSeconds ?? 0,
			dailyFeaturedCompleted: activity?.dailyFeaturedCompleted ?? false,
			streakTokenEarned: activity?.streakTokenEarned ?? false,
		};

		// Calculate intensity level for heatmap (0-4)
		const exerciseCount = activity?.uniqueExercisesCompleted ?? 0;
		if (exerciseCount === 0) {
			dayData.intensity = 0;
		} else if (exerciseCount <= 2) {
			dayData.intensity = 1;
		} else if (exerciseCount <= 5) {
			dayData.intensity = 2;
		} else if (exerciseCount <= 10) {
			dayData.intensity = 3;
		} else {
			dayData.intensity = 4;
		}

		if (formatHuman) {
			dayData.dateFormatted = formatShortDate(dateStr, locale);
			if (activity?.totalTimeSeconds) {
				dayData.totalTimeFormatted = formatDurationForLocale(activity.totalTimeSeconds, locale);
			}
		}

		days.push(dayData);
	}

	// Calculate summary stats for the month
	const totalDays = activities.filter((a) => a.uniqueExercisesCompleted > 0).length;
	const totalExercises = activities.reduce((sum, a) => sum + a.uniqueExercisesCompleted, 0);
	const totalTime = activities.reduce((sum, a) => sum + a.totalTimeSeconds, 0);
	const featuredCompleted = activities.filter((a) => a.dailyFeaturedCompleted).length;

	const summary: Record<string, unknown> = {
		year,
		month,
		daysActive: totalDays,
		totalExercises,
		totalTimeSeconds: totalTime,
		dailyFeaturedCompleted: featuredCompleted,
		completionRate: lastDay > 0 ? Math.round((totalDays / lastDay) * 100) : 0,
	};

	if (formatHuman) {
		summary.monthName = new Date(year, month - 1).toLocaleString(locale, { month: "long" });
		summary.totalTimeFormatted = formatDurationForLocale(totalTime, locale);
	}

	return c.json({
		success: true,
		calendar: {
			summary,
			days,
		},
	});
}
