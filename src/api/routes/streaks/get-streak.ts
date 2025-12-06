import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { streak, userProfile } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	formatDateForLocale,
	formatRelativeDate,
	getLocaleFromContext,
} from "../../lib/utils/date-formatter";
import { GetStreakQuerySchema } from "../../lib/validations/streak";
import { type BillingVariables, getEffectiveFeatures } from "../../middleware/billing";

type StreakContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/streaks - Get user's streak information with optional human formatting.
 */
export async function getStreak(c: StreakContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate query params
	const queryResult = GetStreakQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { format } = queryResult.data;
	const formatHuman = format === "human";

	const features = getEffectiveFeatures(c);

	// Get user's streak and profile (for locale)
	const [[userStreak], [profile]] = await Promise.all([
		db
			.select({
				currentStreak: streak.currentStreak,
				streakStartDate: streak.streakStartDate,
				lastCompletedDate: streak.lastCompletedDate,
				longestStreak: streak.longestStreak,
				longestStreakStartDate: streak.longestStreakStartDate,
				longestStreakEndDate: streak.longestStreakEndDate,
				freezeTokensAvailable: streak.freezeTokensAvailable,
				freezeTokensEarnedTotal: streak.freezeTokensEarnedTotal,
				freezeTokensUsedTotal: streak.freezeTokensUsedTotal,
				lastFreezeUsedAt: streak.lastFreezeUsedAt,
				graceDaysRemaining: streak.graceDaysRemaining,
				graceDayUsedAt: streak.graceDayUsedAt,
				totalDaysCompleted: streak.totalDaysCompleted,
				updatedAt: streak.updatedAt,
			})
			.from(streak)
			.where(eq(streak.userId, user.id))
			.limit(1),
		db
			.select({ locale: userProfile.locale })
			.from(userProfile)
			.where(eq(userProfile.userId, user.id))
			.limit(1),
	]);

	// Get locale for formatting
	const locale = getLocaleFromContext(c, profile?.locale);

	// Return default values if no streak record exists
	const streakData = userStreak ?? {
		currentStreak: 0,
		streakStartDate: null,
		lastCompletedDate: null,
		longestStreak: 0,
		longestStreakStartDate: null,
		longestStreakEndDate: null,
		freezeTokensAvailable: 0,
		freezeTokensEarnedTotal: 0,
		freezeTokensUsedTotal: 0,
		lastFreezeUsedAt: null,
		graceDaysRemaining: 1,
		graceDayUsedAt: null,
		totalDaysCompleted: 0,
		updatedAt: null,
	};

	// Calculate streak status
	const today = new Date().toISOString().split("T")[0] as string;
	const lastCompleted = streakData.lastCompletedDate;

	let streakStatus: "active" | "at_risk" | "broken" = "active";

	if (!lastCompleted) {
		streakStatus = streakData.currentStreak === 0 ? "active" : "broken";
	} else {
		const lastCompletedDate = new Date(lastCompleted);
		const todayDate = new Date(today);
		const daysDiff = Math.floor(
			(todayDate.getTime() - lastCompletedDate.getTime()) / (1000 * 60 * 60 * 24)
		);

		if (daysDiff === 0) {
			// Completed today
			streakStatus = "active";
		} else if (daysDiff === 1) {
			// Yesterday - still active but need to complete today
			streakStatus = "at_risk";
		} else {
			// Missed more than 1 day
			streakStatus = "broken";
		}
	}

	// Check if streak protection is available (premium feature)
	const hasStreakProtection = features.streakProtection;

	// Free users: max 1 token, Premium: unlimited
	const effectiveTokens = hasStreakProtection
		? streakData.freezeTokensAvailable
		: Math.min(streakData.freezeTokensAvailable, 1);

	// Build response
	const response: Record<string, unknown> = {
		success: true,
		streak: {
			current: streakData.currentStreak,
			status: streakStatus,
			startDate: streakData.streakStartDate,
			lastCompletedDate: streakData.lastCompletedDate,
			longest: streakData.longestStreak,
			longestStartDate: streakData.longestStreakStartDate,
			longestEndDate: streakData.longestStreakEndDate,
			totalDaysCompleted: streakData.totalDaysCompleted,
		},
		protection: {
			hasStreakProtection,
			freezeTokensAvailable: effectiveTokens,
			freezeTokensMax: hasStreakProtection ? null : 1, // null = unlimited
			freezeTokensEarnedTotal: streakData.freezeTokensEarnedTotal,
			freezeTokensUsedTotal: streakData.freezeTokensUsedTotal,
			lastFreezeUsedAt: streakData.lastFreezeUsedAt?.toISOString() ?? null,
			graceDaysRemaining: streakData.graceDaysRemaining,
			graceDayUsedAt: streakData.graceDayUsedAt?.toISOString() ?? null,
		},
		lastUpdated: streakData.updatedAt?.toISOString() ?? null,
	};

	// Add formatted fields if requested
	if (formatHuman) {
		const streakFormatted: Record<string, string | null> = {};
		const protectionFormatted: Record<string, string | null> = {};

		if (streakData.streakStartDate) {
			streakFormatted.startDateFormatted = formatDateForLocale(streakData.streakStartDate, locale);
		}
		if (streakData.lastCompletedDate) {
			streakFormatted.lastCompletedDateFormatted = formatRelativeDate(
				streakData.lastCompletedDate,
				locale
			);
		}
		if (streakData.longestStreakStartDate) {
			streakFormatted.longestStartDateFormatted = formatDateForLocale(
				streakData.longestStreakStartDate,
				locale
			);
		}
		if (streakData.longestStreakEndDate) {
			streakFormatted.longestEndDateFormatted = formatDateForLocale(
				streakData.longestStreakEndDate,
				locale
			);
		}

		if (streakData.lastFreezeUsedAt) {
			protectionFormatted.lastFreezeUsedAtFormatted = formatRelativeDate(
				streakData.lastFreezeUsedAt,
				locale
			);
		}
		if (streakData.graceDayUsedAt) {
			protectionFormatted.graceDayUsedAtFormatted = formatRelativeDate(
				streakData.graceDayUsedAt,
				locale
			);
		}
		if (streakData.updatedAt) {
			response.lastUpdatedFormatted = formatRelativeDate(streakData.updatedAt, locale);
		}

		// Merge formatted fields into response
		response.streak = { ...(response.streak as object), ...streakFormatted };
		response.protection = { ...(response.protection as object), ...protectionFormatted };
	}

	return c.json(response);
}
