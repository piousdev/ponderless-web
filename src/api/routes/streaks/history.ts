import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { streakHistory, userProfile } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { formatDateForLocale, getLocaleFromContext } from "../../lib/utils/date-formatter";
import { StreakHistoryQuerySchema } from "../../lib/validations/streak";
import type { BillingVariables } from "../../middleware/billing";

type StreakContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/streaks/history - Get paginated streak history.
 */
export async function getStreakHistory(c: StreakContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate query params
	const queryResult = StreakHistoryQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { page, limit, format, dateFrom, dateTo } = queryResult.data;
	const formatHuman = format === "human";
	const offset = (page - 1) * limit;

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

	// Build where conditions
	const conditions = [eq(streakHistory.userId, user.id)];

	if (dateFrom) {
		conditions.push(gte(streakHistory.startDate, dateFrom));
	}
	if (dateTo) {
		conditions.push(lte(streakHistory.endDate, dateTo));
	}

	// Get total count and history
	const [countResult, history] = await Promise.all([
		db
			.select({ count: sql<number>`count(*)` })
			.from(streakHistory)
			.where(and(...conditions)),
		db
			.select({
				id: streakHistory.id,
				streakLength: streakHistory.streakLength,
				startDate: streakHistory.startDate,
				endDate: streakHistory.endDate,
				endReason: streakHistory.endReason,
				createdAt: streakHistory.createdAt,
			})
			.from(streakHistory)
			.where(and(...conditions))
			.orderBy(desc(streakHistory.endDate))
			.limit(limit)
			.offset(offset),
	]);

	const total = Number(countResult[0]?.count ?? 0);
	const totalPages = Math.ceil(total / limit);

	// Format response
	const items = history.map((item) => {
		const base: Record<string, unknown> = {
			id: item.id,
			streakLength: item.streakLength,
			startDate: item.startDate,
			endDate: item.endDate,
			endReason: item.endReason,
			createdAt: item.createdAt.toISOString(),
		};

		if (formatHuman) {
			base.startDateFormatted = formatDateForLocale(item.startDate, locale);
			base.endDateFormatted = formatDateForLocale(item.endDate, locale);
			base.durationText = `${item.streakLength} day${item.streakLength === 1 ? "" : "s"}`;
		}

		return base;
	});

	return c.json({
		success: true,
		history: items,
		pagination: {
			page,
			limit,
			total,
			totalPages,
			hasMore: page < totalPages,
		},
	});
}
