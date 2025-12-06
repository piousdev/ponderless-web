import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { streak, streakTokenTransaction, userProfile } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { formatRelativeDate, getLocaleFromContext } from "../../lib/utils/date-formatter";
import {
	GetTokensQuerySchema,
	TokenHistoryQuerySchema,
	type TokenTransactionType,
} from "../../lib/validations/streak";
import { type BillingVariables, getEffectiveFeatures } from "../../middleware/billing";

type StreakContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/streaks/tokens - Get available freeze tokens.
 */
export async function getTokens(c: StreakContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate query params
	const queryResult = GetTokensQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { format } = queryResult.data;
	const formatHuman = format === "human";
	const features = getEffectiveFeatures(c);

	// Get user's streak tokens and profile
	const [[userStreak], [profile]] = await Promise.all([
		db
			.select({
				freezeTokensAvailable: streak.freezeTokensAvailable,
				freezeTokensEarnedTotal: streak.freezeTokensEarnedTotal,
				freezeTokensUsedTotal: streak.freezeTokensUsedTotal,
				lastFreezeUsedAt: streak.lastFreezeUsedAt,
			})
			.from(streak)
			.where(eq(streak.userId, user.id))
			.limit(1),
		formatHuman
			? db
					.select({ locale: userProfile.locale })
					.from(userProfile)
					.where(eq(userProfile.userId, user.id))
					.limit(1)
			: Promise.resolve([null]),
	]);

	const locale = formatHuman ? getLocaleFromContext(c, profile?.locale) : "en";

	// Default values if no streak record
	const tokenData = userStreak ?? {
		freezeTokensAvailable: 0,
		freezeTokensEarnedTotal: 0,
		freezeTokensUsedTotal: 0,
		lastFreezeUsedAt: null,
	};

	// Free users: max 1 token, Premium: unlimited
	const effectiveTokens = features.streakProtection
		? tokenData.freezeTokensAvailable
		: Math.min(tokenData.freezeTokensAvailable, 1);

	const response: Record<string, unknown> = {
		success: true,
		tokens: {
			available: effectiveTokens,
			earnedTotal: tokenData.freezeTokensEarnedTotal,
			usedTotal: tokenData.freezeTokensUsedTotal,
			lastUsedAt: tokenData.lastFreezeUsedAt?.toISOString() ?? null,
			isPremium: features.streakProtection,
			maxTokens: features.streakProtection ? null : 1, // null = unlimited
		},
	};

	if (formatHuman && tokenData.lastFreezeUsedAt) {
		(response.tokens as Record<string, unknown>).lastUsedAtFormatted = formatRelativeDate(
			tokenData.lastFreezeUsedAt,
			locale
		);
	}

	return c.json(response);
}

/**
 * GET /api/streaks/tokens/history - Get token transaction history.
 */
export async function getTokenHistory(c: StreakContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate query params
	const queryResult = TokenHistoryQuerySchema.safeParse(c.req.query());
	if (!queryResult.success) {
		return c.json(
			{ error: "Invalid query parameters", details: queryResult.error.flatten().fieldErrors },
			400
		);
	}

	const { page, limit, format, type, dateFrom, dateTo } = queryResult.data;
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
	const conditions = [eq(streakTokenTransaction.userId, user.id)];

	if (type) {
		conditions.push(eq(streakTokenTransaction.type, type));
	}
	if (dateFrom) {
		conditions.push(gte(streakTokenTransaction.createdAt, new Date(dateFrom)));
	}
	if (dateTo) {
		// Add a day to include the full end date
		const endDate = new Date(dateTo);
		endDate.setDate(endDate.getDate() + 1);
		conditions.push(lte(streakTokenTransaction.createdAt, endDate));
	}

	// Get total count and transactions
	const [countResult, transactions] = await Promise.all([
		db
			.select({ count: sql<number>`count(*)` })
			.from(streakTokenTransaction)
			.where(and(...conditions)),
		db
			.select({
				id: streakTokenTransaction.id,
				type: streakTokenTransaction.type,
				amount: streakTokenTransaction.amount,
				reason: streakTokenTransaction.reason,
				balanceAfter: streakTokenTransaction.balanceAfter,
				relatedAchievementId: streakTokenTransaction.relatedAchievementId,
				createdAt: streakTokenTransaction.createdAt,
			})
			.from(streakTokenTransaction)
			.where(and(...conditions))
			.orderBy(desc(streakTokenTransaction.createdAt))
			.limit(limit)
			.offset(offset),
	]);

	const total = Number(countResult[0]?.count ?? 0);
	const totalPages = Math.ceil(total / limit);

	// Format response
	const items = transactions.map((item) => {
		const base: Record<string, unknown> = {
			id: item.id,
			type: item.type as TokenTransactionType,
			amount: item.amount,
			reason: item.reason,
			balanceAfter: item.balanceAfter,
			relatedAchievementId: item.relatedAchievementId,
			createdAt: item.createdAt.toISOString(),
		};

		if (formatHuman) {
			base.createdAtFormatted = formatRelativeDate(item.createdAt, locale);
			// Human-readable type
			const typeLabels: Record<string, string> = {
				earned: "Earned",
				used: "Used",
				expired: "Expired",
				granted: "Granted",
			};
			base.typeFormatted = typeLabels[item.type] ?? item.type;
		}

		return base;
	});

	return c.json({
		success: true,
		transactions: items,
		pagination: {
			page,
			limit,
			total,
			totalPages,
			hasMore: page < totalPages,
		},
	});
}
