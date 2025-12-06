/**
 * Performance Summary Service
 *
 * Computes aggregated performance metrics per user per module per time window.
 * Includes: avg, median, std deviation, trends (linear regression), strong/weak areas.
 */

import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../../db";
import { exerciseAttempt, performanceSummary } from "../../db/schema";
import { logger } from "../../lib/logger";
import { MINIMUM_DATA, PERFORMANCE_THRESHOLDS, TIME_WINDOWS, type TimeWindow } from "./constants";

interface AttemptData {
	score: number;
	completedAt: Date;
	exerciseType: string;
	exerciseId: string;
}

interface PerformanceMetrics {
	totalExercises: number;
	avgScore: number | null;
	medianScore: number | null;
	scoreStdDeviation: number | null;
	avgTimeSeconds: number | null;
	scoreTrend: "improving" | "stable" | "declining" | null;
	trendSlope: number | null;
	trendConfidence: number | null;
	strongQuestionTypes: string[];
	weakQuestionTypes: string[];
}

/**
 * Calculate the median of an array of numbers.
 */
function calculateMedian(values: number[]): number | null {
	if (values.length === 0) return null;

	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);

	if (sorted.length % 2 !== 0) {
		return sorted[mid] ?? null;
	}
	const a = sorted[mid - 1];
	const b = sorted[mid];
	return a !== undefined && b !== undefined ? (a + b) / 2 : null;
}

/**
 * Calculate standard deviation.
 */
function calculateStdDeviation(values: number[], mean: number): number | null {
	if (values.length < 2) return null;

	const squaredDiffs = values.map((v) => (v - mean) ** 2);
	const variance = squaredDiffs.reduce((a, b) => a + b, 0) / (values.length - 1);
	return Math.sqrt(variance);
}

/**
 * Calculate linear regression for trend analysis.
 * Returns slope and R² (coefficient of determination).
 */
function calculateLinearRegression(
	data: Array<{ x: number; y: number }>
): { slope: number; rSquared: number } | null {
	if (data.length < MINIMUM_DATA.daysForTrend) return null;

	const n = data.length;
	const sumX = data.reduce((acc, d) => acc + d.x, 0);
	const sumY = data.reduce((acc, d) => acc + d.y, 0);
	const sumXY = data.reduce((acc, d) => acc + d.x * d.y, 0);
	const sumXX = data.reduce((acc, d) => acc + d.x * d.x, 0);
	const _sumYY = data.reduce((acc, d) => acc + d.y * d.y, 0); // Reserved for extended stats

	const denominator = n * sumXX - sumX * sumX;
	if (denominator === 0) return null;

	const slope = (n * sumXY - sumX * sumY) / denominator;
	const intercept = (sumY - slope * sumX) / n;

	// Calculate R² (coefficient of determination)
	const yMean = sumY / n;
	const ssTotal = data.reduce((acc, d) => acc + (d.y - yMean) ** 2, 0);
	const ssResidual = data.reduce((acc, d) => {
		const predicted = slope * d.x + intercept;
		return acc + (d.y - predicted) ** 2;
	}, 0);

	const rSquared = ssTotal === 0 ? 0 : 1 - ssResidual / ssTotal;

	return { slope, rSquared };
}

/**
 * Determine trend direction from slope.
 */
function determineTrend(slope: number | null): "improving" | "stable" | "declining" | null {
	if (slope === null) return null;

	if (slope > PERFORMANCE_THRESHOLDS.improvingSlope) return "improving";
	if (slope < PERFORMANCE_THRESHOLDS.decliningSlope) return "declining";
	return "stable";
}

/**
 * Identify strong and weak question types based on average scores.
 */
function identifyStrengthsAndWeaknesses(attempts: AttemptData[]): {
	strong: string[];
	weak: string[];
} {
	const typeScores: Record<string, number[]> = {};

	for (const attempt of attempts) {
		if (!typeScores[attempt.exerciseType]) {
			typeScores[attempt.exerciseType] = [];
		}
		const typeScore = typeScores[attempt.exerciseType];
		if (typeScore) {
			typeScore.push(attempt.score);
		}
	}

	const typeAverages: Array<{ type: string; avg: number }> = [];

	for (const [type, scores] of Object.entries(typeScores)) {
		if (scores.length >= 2) {
			// Need at least 2 attempts to judge
			const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
			typeAverages.push({ type, avg });
		}
	}

	// Sort by average score
	typeAverages.sort((a, b) => b.avg - a.avg);

	const strong: string[] = [];
	const weak: string[] = [];

	for (const { type, avg } of typeAverages) {
		if (avg >= PERFORMANCE_THRESHOLDS.excellingThreshold) {
			strong.push(type);
		} else if (avg < PERFORMANCE_THRESHOLDS.lowPerformance) {
			weak.push(type);
		}
	}

	return { strong, weak };
}

/**
 * Get date range for time window.
 */
function getDateRange(timeWindow: TimeWindow): Date | null {
	const now = new Date();

	switch (timeWindow) {
		case TIME_WINDOWS.last7Days:
			return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
		case TIME_WINDOWS.last30Days:
			return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
		case TIME_WINDOWS.allTime:
			return null; // No lower bound
		default:
			return null;
	}
}

/**
 * Compute performance metrics from attempt data.
 */
function computeMetrics(attempts: AttemptData[]): PerformanceMetrics {
	if (attempts.length === 0) {
		return {
			totalExercises: 0,
			avgScore: null,
			medianScore: null,
			scoreStdDeviation: null,
			avgTimeSeconds: null,
			scoreTrend: null,
			trendSlope: null,
			trendConfidence: null,
			strongQuestionTypes: [],
			weakQuestionTypes: [],
		};
	}

	const scores = attempts.map((a) => a.score);
	const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
	const medianScore = calculateMedian(scores);
	const scoreStdDeviation = calculateStdDeviation(scores, avgScore);

	// Prepare data for trend analysis (x = days since first attempt, y = score)
	const sortedByDate = [...attempts].sort(
		(a, b) => a.completedAt.getTime() - b.completedAt.getTime()
	);
	const firstAttempt = sortedByDate[0];
	const firstDate = firstAttempt ? firstAttempt.completedAt.getTime() : Date.now();

	const trendData = sortedByDate.map((a) => ({
		x: (a.completedAt.getTime() - firstDate) / (24 * 60 * 60 * 1000), // Days
		y: a.score,
	}));

	const regression = calculateLinearRegression(trendData);
	const scoreTrend = determineTrend(regression?.slope ?? null);

	// Identify strengths and weaknesses
	const { strong, weak } = identifyStrengthsAndWeaknesses(attempts);

	return {
		totalExercises: attempts.length,
		avgScore: Math.round(avgScore * 100) / 100,
		medianScore,
		scoreStdDeviation:
			scoreStdDeviation !== null ? Math.round(scoreStdDeviation * 100) / 100 : null,
		avgTimeSeconds: null, // Would need duration data
		scoreTrend,
		trendSlope: regression?.slope ? Math.round(regression.slope * 10000) / 10000 : null,
		trendConfidence: regression?.rSquared ? Math.round(regression.rSquared * 1000) / 1000 : null,
		strongQuestionTypes: strong,
		weakQuestionTypes: weak,
	};
}

/**
 * Fetch attempts for a user/module within a time window.
 */
async function fetchAttempts(
	userId: string,
	moduleId: string,
	timeWindow: TimeWindow
): Promise<AttemptData[]> {
	const startDate = getDateRange(timeWindow);

	const conditions = [
		eq(exerciseAttempt.userId, userId),
		eq(exerciseAttempt.moduleId, moduleId),
		eq(exerciseAttempt.status, "completed"),
		sql`${exerciseAttempt.score} IS NOT NULL`,
	];

	if (startDate) {
		conditions.push(gte(exerciseAttempt.completedAt, startDate));
	}

	const attempts = await db
		.select({
			score: exerciseAttempt.score,
			completedAt: exerciseAttempt.completedAt,
			exerciseId: exerciseAttempt.exerciseId,
		})
		.from(exerciseAttempt)
		.where(and(...conditions))
		.orderBy(desc(exerciseAttempt.completedAt));

	// Get exercise types via join (simplified - we'll use exercise_id for now)
	// In production, this would join with the exercise table
	return attempts
		.filter((a) => a.score !== null && a.completedAt !== null)
		.map((a) => ({
			score: a.score as number,
			completedAt: a.completedAt as Date,
			exerciseType: "unknown", // Would come from exercise join
			exerciseId: a.exerciseId,
		}));
}

/**
 * Compute and store performance summary for a user/module/time window.
 */
export async function computePerformanceSummary(
	userId: string,
	moduleId: string,
	timeWindow: TimeWindow
): Promise<PerformanceMetrics> {
	const attempts = await fetchAttempts(userId, moduleId, timeWindow);
	const metrics = computeMetrics(attempts);

	const today = new Date().toISOString().split("T")[0] ?? new Date().toISOString().slice(0, 10);

	// Upsert the summary
	await db
		.insert(performanceSummary)
		.values({
			userId,
			moduleId,
			summaryDate: today,
			timeWindow,
			totalExercises: metrics.totalExercises,
			avgScore: metrics.avgScore?.toString() ?? null,
			medianScore: metrics.medianScore?.toString() ?? null,
			scoreStdDeviation: metrics.scoreStdDeviation?.toString() ?? null,
			avgTimeSeconds: metrics.avgTimeSeconds,
			scoreTrend: metrics.scoreTrend,
			trendSlope: metrics.trendSlope?.toString() ?? null,
			trendConfidence: metrics.trendConfidence?.toString() ?? null,
			strongQuestionTypes: metrics.strongQuestionTypes,
			weakQuestionTypes: metrics.weakQuestionTypes,
		})
		.onConflictDoUpdate({
			target: [
				performanceSummary.userId,
				performanceSummary.moduleId,
				performanceSummary.summaryDate,
				performanceSummary.timeWindow,
			],
			set: {
				totalExercises: metrics.totalExercises,
				avgScore: metrics.avgScore?.toString() ?? null,
				medianScore: metrics.medianScore?.toString() ?? null,
				scoreStdDeviation: metrics.scoreStdDeviation?.toString() ?? null,
				avgTimeSeconds: metrics.avgTimeSeconds,
				scoreTrend: metrics.scoreTrend,
				trendSlope: metrics.trendSlope?.toString() ?? null,
				trendConfidence: metrics.trendConfidence?.toString() ?? null,
				strongQuestionTypes: metrics.strongQuestionTypes,
				weakQuestionTypes: metrics.weakQuestionTypes,
				computedAt: new Date(),
			},
		});

	logger.debug(
		{ userId, moduleId, timeWindow, totalExercises: metrics.totalExercises },
		"Performance summary computed"
	);

	return metrics;
}

/**
 * Compute all time windows for a user/module.
 */
export async function computeAllSummaries(
	userId: string,
	moduleId: string
): Promise<Record<TimeWindow, PerformanceMetrics>> {
	const results: Record<string, PerformanceMetrics> = {};

	for (const timeWindow of Object.values(TIME_WINDOWS)) {
		results[timeWindow] = await computePerformanceSummary(userId, moduleId, timeWindow);
	}

	return results as Record<TimeWindow, PerformanceMetrics>;
}

/**
 * Get the latest performance summary for a user/module.
 */
export async function getLatestSummary(
	userId: string,
	moduleId: string,
	timeWindow: TimeWindow = TIME_WINDOWS.last30Days
): Promise<typeof performanceSummary.$inferSelect | null> {
	const [summary] = await db
		.select()
		.from(performanceSummary)
		.where(
			and(
				eq(performanceSummary.userId, userId),
				eq(performanceSummary.moduleId, moduleId),
				eq(performanceSummary.timeWindow, timeWindow)
			)
		)
		.orderBy(desc(performanceSummary.summaryDate))
		.limit(1);

	return summary ?? null;
}
