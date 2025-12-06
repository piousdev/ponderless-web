/**
 * Adaptive Profile Service
 *
 * Computes and updates adaptive learning profiles for users.
 * Uses exponential decay weighting, EWMA for velocity, and configurable half-lives.
 */

import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../../db";
import { adaptationLog, adaptiveProfile, exerciseAttempt } from "../../db/schema";
import { logger } from "../../lib/logger";
import {
	DIFFICULTY_PARAMS,
	HALF_LIFE_DAYS,
	MINIMUM_DATA,
	PERFORMANCE_THRESHOLDS,
} from "./constants";

interface WeightedAttempt {
	score: number;
	weight: number;
	daysAgo: number;
}

interface AdaptiveMetrics {
	weightedScore: number | null;
	performanceVelocity: number | null;
	consistencyScore: number | null;
	detectedDifficultyPreference: number | null;
	recommendedDifficulty: number; // Always has a value (defaults to 50)
	needsSupport: boolean;
	isExcelling: boolean;
	isPlateaued: boolean;
	crossModuleBoost: number;
	hasMinimumData: boolean;
	exerciseCount: number;
}

interface AdaptationTrigger {
	trigger: string;
	value: number;
	action: string;
	timestamp: string;
}

/**
 * Calculate exponential decay weight for a given number of days ago.
 * Formula: weight = e^(-ln(2) / halfLife * daysAgo)
 */
function calculateDecayWeight(daysAgo: number, halfLifeDays: number): number {
	const lambda = Math.LN2 / halfLifeDays;
	return Math.exp(-lambda * daysAgo);
}

/**
 * Calculate weighted score using exponential decay.
 */
function calculateWeightedScore(attempts: WeightedAttempt[]): number | null {
	if (attempts.length === 0) return null;

	let weightedSum = 0;
	let totalWeight = 0;

	for (const attempt of attempts) {
		weightedSum += attempt.score * attempt.weight;
		totalWeight += attempt.weight;
	}

	return totalWeight > 0 ? weightedSum / totalWeight : null;
}

/**
 * Calculate performance velocity using Exponentially Weighted Moving Average (EWMA).
 * Positive velocity = improving, negative = declining.
 */
function calculateVelocity(attempts: WeightedAttempt[]): number | null {
	if (attempts.length < MINIMUM_DATA.exercisesForAdaptation) return null;

	// Sort by recency (most recent first has lower daysAgo)
	const sorted = [...attempts].sort((a, b) => a.daysAgo - b.daysAgo);

	const firstAttempt = sorted[0];
	if (!firstAttempt) return 0;

	// Calculate EWMA with alpha = 0.3 (gives ~50% weight to last 2-3 observations)
	const alpha = 0.3;
	let ewma = firstAttempt.score;
	let prevEwma = ewma;

	for (let i = 1; i < sorted.length; i++) {
		const attempt = sorted[i];
		if (!attempt) continue;
		prevEwma = ewma;
		ewma = alpha * attempt.score + (1 - alpha) * ewma;
	}

	// Velocity is the difference between recent EWMA and older EWMA
	// Normalized to -10 to +10 scale
	const velocity = (ewma - prevEwma) / 10;
	return Math.round(velocity * 10000) / 10000;
}

/**
 * Calculate consistency score (inverse of variance, scaled 0-100).
 * High consistency = low variance = high score.
 */
function calculateConsistency(attempts: WeightedAttempt[]): number | null {
	if (attempts.length < 3) return null;

	const scores = attempts.map((a) => a.score);
	const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
	const variance = scores.reduce((acc, s) => acc + (s - mean) ** 2, 0) / (scores.length - 1);
	const stdDev = Math.sqrt(variance);

	// Convert to 0-100 scale (low std dev = high consistency)
	// Assuming max reasonable std dev is 40
	const consistency = Math.max(0, 100 - stdDev * 2.5);
	return Math.round(consistency * 100) / 100;
}

/**
 * Detect user's preferred difficulty based on where they perform best.
 */
function detectDifficultyPreference(
	attempts: Array<{ score: number; difficulty: number }>
): number | null {
	if (attempts.length < MINIMUM_DATA.exercisesForRecommendation) return null;

	// Group by difficulty ranges (1-25, 26-50, 51-75, 76-100)
	const ranges = [
		{ min: 1, max: 25, scores: [] as number[] },
		{ min: 26, max: 50, scores: [] as number[] },
		{ min: 51, max: 75, scores: [] as number[] },
		{ min: 76, max: 100, scores: [] as number[] },
	];

	for (const attempt of attempts) {
		const range = ranges.find((r) => attempt.difficulty >= r.min && attempt.difficulty <= r.max);
		if (range) {
			range.scores.push(attempt.score);
		}
	}

	// Find the range with best performance (avg score > 70 and most attempts)
	let bestRange = null;
	let bestScore = 0;

	for (const range of ranges) {
		if (range.scores.length >= 2) {
			const avg = range.scores.reduce((a, b) => a + b, 0) / range.scores.length;
			if (avg >= 70 && avg > bestScore) {
				bestScore = avg;
				bestRange = range;
			}
		}
	}

	return bestRange ? Math.round((bestRange.min + bestRange.max) / 2) : null;
}

/**
 * Calculate recommended difficulty for next exercise.
 */
function calculateRecommendedDifficulty(
	weightedScore: number | null,
	velocity: number | null,
	currentDifficulty: number | null
): number {
	// Start at default if no data
	const current = currentDifficulty ?? 50;
	const score = weightedScore ?? 50;

	let adjustment = 0;

	// Base adjustment from score
	if (score >= PERFORMANCE_THRESHOLDS.excellingThreshold) {
		adjustment += DIFFICULTY_PARAMS.adjustmentStep;
	} else if (score < PERFORMANCE_THRESHOLDS.lowPerformance) {
		adjustment -= DIFFICULTY_PARAMS.adjustmentStep;
	}

	// Velocity modifier
	if (velocity !== null) {
		adjustment += velocity * DIFFICULTY_PARAMS.velocityMultiplier;
	}

	const newDifficulty = Math.round(current + adjustment);

	// Clamp to valid range
	return Math.max(
		DIFFICULTY_PARAMS.minDifficulty,
		Math.min(DIFFICULTY_PARAMS.maxDifficulty, newDifficulty)
	);
}

/**
 * Determine status flags based on metrics.
 */
function determineStatusFlags(
	weightedScore: number | null,
	velocity: number | null,
	consistency: number | null
): { needsSupport: boolean; isExcelling: boolean; isPlateaued: boolean } {
	const needsSupport =
		weightedScore !== null && weightedScore < PERFORMANCE_THRESHOLDS.lowPerformance;

	const isExcelling =
		weightedScore !== null && weightedScore >= PERFORMANCE_THRESHOLDS.excellingThreshold;

	const isPlateaued =
		velocity !== null && Math.abs(velocity) < 0.1 && consistency !== null && consistency > 80;

	return { needsSupport, isExcelling, isPlateaued };
}

/**
 * Fetch recent attempts for a user/module with difficulty data.
 */
async function fetchRecentAttempts(
	userId: string,
	moduleId: string,
	halfLifeDays: number
): Promise<Array<{ score: number; weight: number; daysAgo: number; difficulty: number }>> {
	// Fetch attempts from the last 90 days (3x typical half-life)
	const cutoffDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

	const attempts = await db
		.select({
			score: exerciseAttempt.score,
			completedAt: exerciseAttempt.completedAt,
			difficulty: exerciseAttempt.exerciseDifficultyScore,
		})
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, userId),
				eq(exerciseAttempt.moduleId, moduleId),
				eq(exerciseAttempt.status, "completed"),
				sql`${exerciseAttempt.score} IS NOT NULL`,
				gte(exerciseAttempt.completedAt, cutoffDate)
			)
		)
		.orderBy(desc(exerciseAttempt.completedAt));

	const now = Date.now();

	return attempts
		.filter((a) => a.score !== null && a.completedAt !== null)
		.map((a) => {
			const daysAgo = (now - (a.completedAt as Date).getTime()) / (24 * 60 * 60 * 1000);
			return {
				score: a.score as number,
				weight: calculateDecayWeight(daysAgo, halfLifeDays),
				daysAgo,
				difficulty: a.difficulty,
			};
		});
}

/**
 * Log an adaptation to the adaptation_log table.
 */
async function logAdaptation(
	userId: string,
	moduleId: string | null,
	adaptationType: string,
	previousValue: unknown,
	newValue: unknown,
	reason: string,
	triggerSource: string
): Promise<void> {
	await db.insert(adaptationLog).values({
		userId,
		moduleId,
		adaptationType,
		previousValue,
		newValue,
		reason,
		triggerSource,
	});
}

/**
 * Compute adaptive profile metrics for a user/module.
 */
export async function computeAdaptiveProfile(
	userId: string,
	moduleId: string,
	halfLifeDays: number = HALF_LIFE_DAYS.default
): Promise<AdaptiveMetrics> {
	const attempts = await fetchRecentAttempts(userId, moduleId, halfLifeDays);

	const hasMinimumData = attempts.length >= MINIMUM_DATA.exercisesForAdaptation;

	if (!hasMinimumData) {
		return {
			weightedScore: null,
			performanceVelocity: null,
			consistencyScore: null,
			detectedDifficultyPreference: null,
			recommendedDifficulty: 50, // Default starting difficulty
			needsSupport: false,
			isExcelling: false,
			isPlateaued: false,
			crossModuleBoost: 0,
			hasMinimumData: false,
			exerciseCount: attempts.length,
		};
	}

	const weightedAttempts: WeightedAttempt[] = attempts.map((a) => ({
		score: a.score,
		weight: a.weight,
		daysAgo: a.daysAgo,
	}));

	const weightedScore = calculateWeightedScore(weightedAttempts);
	const performanceVelocity = calculateVelocity(weightedAttempts);
	const consistencyScore = calculateConsistency(weightedAttempts);
	const detectedDifficultyPreference = detectDifficultyPreference(attempts);

	// Get current profile to determine adjustment
	const [currentProfile] = await db
		.select({ recommendedDifficulty: adaptiveProfile.recommendedDifficulty })
		.from(adaptiveProfile)
		.where(and(eq(adaptiveProfile.userId, userId), eq(adaptiveProfile.moduleId, moduleId)))
		.limit(1);

	const recommendedDifficulty = calculateRecommendedDifficulty(
		weightedScore,
		performanceVelocity,
		currentProfile?.recommendedDifficulty ?? null
	);

	const { needsSupport, isExcelling, isPlateaued } = determineStatusFlags(
		weightedScore,
		performanceVelocity,
		consistencyScore
	);

	return {
		weightedScore: weightedScore !== null ? Math.round(weightedScore * 100) / 100 : null,
		performanceVelocity,
		consistencyScore,
		detectedDifficultyPreference,
		recommendedDifficulty,
		needsSupport,
		isExcelling,
		isPlateaued,
		crossModuleBoost: 0, // Calculated separately
		hasMinimumData: true,
		exerciseCount: attempts.length,
	};
}

/**
 * Update adaptive profile in database.
 */
export async function updateAdaptiveProfile(
	userId: string,
	moduleId: string,
	metrics: AdaptiveMetrics,
	triggerSource: string = "daily_batch"
): Promise<void> {
	const triggers: AdaptationTrigger[] = [];
	const now = new Date().toISOString();

	// Get existing profile for comparison
	const [existing] = await db
		.select()
		.from(adaptiveProfile)
		.where(and(eq(adaptiveProfile.userId, userId), eq(adaptiveProfile.moduleId, moduleId)))
		.limit(1);

	// Build triggers array for significant changes
	if (existing) {
		const prevScore = existing.weightedScore ? Number.parseFloat(existing.weightedScore) : null;
		if (
			metrics.weightedScore !== null &&
			prevScore !== null &&
			Math.abs(metrics.weightedScore - prevScore) > 5
		) {
			triggers.push({
				trigger: "score_change",
				value: metrics.weightedScore - prevScore,
				action: "updated_weighted_score",
				timestamp: now,
			});
		}

		if (existing.recommendedDifficulty !== metrics.recommendedDifficulty) {
			triggers.push({
				trigger: "difficulty_adjustment",
				value: metrics.recommendedDifficulty,
				action: "updated_recommended_difficulty",
				timestamp: now,
			});
		}

		if (existing.needsSupport !== metrics.needsSupport) {
			triggers.push({
				trigger: "status_change",
				value: metrics.needsSupport ? 1 : 0,
				action: metrics.needsSupport ? "flagged_needs_support" : "cleared_needs_support",
				timestamp: now,
			});
		}
	}

	// Upsert the profile
	await db
		.insert(adaptiveProfile)
		.values({
			userId,
			moduleId,
			weightedScore: metrics.weightedScore?.toString() ?? null,
			performanceVelocity: metrics.performanceVelocity?.toString() ?? null,
			consistencyScore: metrics.consistencyScore?.toString() ?? null,
			detectedDifficultyPreference: metrics.detectedDifficultyPreference,
			recommendedDifficulty: metrics.recommendedDifficulty,
			needsSupport: metrics.needsSupport,
			isExcelling: metrics.isExcelling,
			isPlateaued: metrics.isPlateaued,
			crossModuleBoost: metrics.crossModuleBoost,
			lastAdaptationTriggers: triggers,
			hasMinimumData: metrics.hasMinimumData,
			exerciseCount: metrics.exerciseCount,
			lastComputedAt: new Date(),
			updatedAt: new Date(),
		})
		.onConflictDoUpdate({
			target: [adaptiveProfile.userId, adaptiveProfile.moduleId],
			set: {
				weightedScore: metrics.weightedScore?.toString() ?? null,
				performanceVelocity: metrics.performanceVelocity?.toString() ?? null,
				consistencyScore: metrics.consistencyScore?.toString() ?? null,
				detectedDifficultyPreference: metrics.detectedDifficultyPreference,
				recommendedDifficulty: metrics.recommendedDifficulty,
				needsSupport: metrics.needsSupport,
				isExcelling: metrics.isExcelling,
				isPlateaued: metrics.isPlateaued,
				crossModuleBoost: metrics.crossModuleBoost,
				lastAdaptationTriggers: triggers,
				hasMinimumData: metrics.hasMinimumData,
				exerciseCount: metrics.exerciseCount,
				lastComputedAt: new Date(),
				updatedAt: new Date(),
			},
		});

	// Log significant adaptations
	if (triggers.length > 0) {
		await logAdaptation(
			userId,
			moduleId,
			"profile_update",
			existing
				? {
						weightedScore: existing.weightedScore,
						recommendedDifficulty: existing.recommendedDifficulty,
						needsSupport: existing.needsSupport,
					}
				: null,
			{
				weightedScore: metrics.weightedScore,
				recommendedDifficulty: metrics.recommendedDifficulty,
				needsSupport: metrics.needsSupport,
			},
			`Updated via ${triggerSource}: ${triggers.map((t) => t.action).join(", ")}`,
			triggerSource
		);
	}

	logger.debug(
		{
			userId,
			moduleId,
			weightedScore: metrics.weightedScore,
			recommendedDifficulty: metrics.recommendedDifficulty,
			triggersCount: triggers.length,
		},
		"Adaptive profile updated"
	);
}

/**
 * Get adaptive profile for a user/module.
 */
export async function getAdaptiveProfile(
	userId: string,
	moduleId: string
): Promise<typeof adaptiveProfile.$inferSelect | null> {
	const [profile] = await db
		.select()
		.from(adaptiveProfile)
		.where(and(eq(adaptiveProfile.userId, userId), eq(adaptiveProfile.moduleId, moduleId)))
		.limit(1);

	return profile ?? null;
}

/**
 * Get all adaptive profiles for a user.
 */
export async function getAllUserProfiles(
	userId: string
): Promise<Array<typeof adaptiveProfile.$inferSelect>> {
	return db
		.select()
		.from(adaptiveProfile)
		.where(eq(adaptiveProfile.userId, userId))
		.orderBy(desc(adaptiveProfile.lastComputedAt));
}
