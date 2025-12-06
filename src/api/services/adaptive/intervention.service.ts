/**
 * Intervention Service
 *
 * Detects when users need support and creates intervention records.
 * Multi-level severity based on educational EWS research.
 */

import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../../db";
import { exerciseAttempt, intervention, performanceSummary } from "../../db/schema";
import { logger } from "../../lib/logger";
import {
	INTERVENTION_SEVERITY,
	INTERVENTION_THRESHOLDS,
	type InterventionSeverity,
	TIME_WINDOWS,
} from "./constants";

type InterventionType =
	| "low_performance"
	| "plateau"
	| "rapid_decline"
	| "streak_risk"
	| "erratic_performance"
	| "long_absence";

interface DetectedIntervention {
	type: InterventionType;
	severity: InterventionSeverity;
	triggerData: {
		metric: string;
		value: number;
		threshold: number;
		context?: Record<string, unknown>;
	};
}

/**
 * Detect low performance intervention.
 * Triggers when user scores below threshold for consecutive exercises.
 */
async function detectLowPerformance(
	userId: string,
	moduleId: string
): Promise<DetectedIntervention | null> {
	const cutoffDate = new Date(
		Date.now() - INTERVENTION_THRESHOLDS.declineDays * 24 * 60 * 60 * 1000
	);

	const recentAttempts = await db
		.select({ score: exerciseAttempt.score })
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
		.orderBy(desc(exerciseAttempt.completedAt))
		.limit(INTERVENTION_THRESHOLDS.lowPerformanceCount + 2);

	if (recentAttempts.length < INTERVENTION_THRESHOLDS.lowPerformanceCount) {
		return null;
	}

	// Check last N attempts
	const lastN = recentAttempts.slice(0, INTERVENTION_THRESHOLDS.lowPerformanceCount);
	const belowThreshold = lastN.filter(
		(a) => (a.score ?? 100) < INTERVENTION_THRESHOLDS.lowPerformanceScore
	);

	if (belowThreshold.length >= INTERVENTION_THRESHOLDS.lowPerformanceCount) {
		const avgScore = lastN.reduce((sum, a) => sum + (a.score ?? 0), 0) / lastN.length;

		// Determine severity based on how far below threshold
		let severity: InterventionSeverity = INTERVENTION_SEVERITY.low;
		if (avgScore < 25) {
			severity = INTERVENTION_SEVERITY.high;
		} else if (avgScore < 35) {
			severity = INTERVENTION_SEVERITY.medium;
		}

		return {
			type: "low_performance",
			severity,
			triggerData: {
				metric: "consecutive_low_scores",
				value: avgScore,
				threshold: INTERVENTION_THRESHOLDS.lowPerformanceScore,
				context: {
					exerciseCount: INTERVENTION_THRESHOLDS.lowPerformanceCount,
					scores: lastN.map((a) => a.score),
				},
			},
		};
	}

	return null;
}

/**
 * Detect plateau intervention.
 * Triggers when user shows no improvement for extended period.
 */
async function detectPlateau(
	userId: string,
	moduleId: string
): Promise<DetectedIntervention | null> {
	// Get performance summary with trend data
	const [summary] = await db
		.select()
		.from(performanceSummary)
		.where(
			and(
				eq(performanceSummary.userId, userId),
				eq(performanceSummary.moduleId, moduleId),
				eq(performanceSummary.timeWindow, TIME_WINDOWS.last30Days)
			)
		)
		.orderBy(desc(performanceSummary.computedAt))
		.limit(1);

	if (!summary || !summary.trendSlope || !summary.trendConfidence) {
		return null;
	}

	const slope = Number.parseFloat(summary.trendSlope);
	const confidence = Number.parseFloat(summary.trendConfidence);

	// Plateau: near-zero slope with high confidence
	if (Math.abs(slope) < 0.1 && confidence > 0.5 && summary.totalExercises >= 10) {
		return {
			type: "plateau",
			severity: INTERVENTION_SEVERITY.medium,
			triggerData: {
				metric: "trend_slope",
				value: slope,
				threshold: 0.1,
				context: {
					confidence,
					totalExercises: summary.totalExercises,
					avgScore: summary.avgScore ? Number.parseFloat(summary.avgScore) : null,
				},
			},
		};
	}

	return null;
}

/**
 * Detect rapid decline intervention.
 * Triggers when user's score drops significantly in short period.
 */
async function detectRapidDecline(
	userId: string,
	moduleId: string
): Promise<DetectedIntervention | null> {
	const recentCutoff = new Date(
		Date.now() - INTERVENTION_THRESHOLDS.declineDays * 24 * 60 * 60 * 1000
	);
	const olderCutoff = new Date(
		Date.now() - INTERVENTION_THRESHOLDS.declineDays * 2 * 24 * 60 * 60 * 1000
	);

	// Get recent attempts (last 7 days)
	const recentAttempts = await db
		.select({ score: exerciseAttempt.score })
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, userId),
				eq(exerciseAttempt.moduleId, moduleId),
				eq(exerciseAttempt.status, "completed"),
				sql`${exerciseAttempt.score} IS NOT NULL`,
				gte(exerciseAttempt.completedAt, recentCutoff)
			)
		);

	// Get older attempts (7-14 days ago)
	const olderAttempts = await db
		.select({ score: exerciseAttempt.score })
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, userId),
				eq(exerciseAttempt.moduleId, moduleId),
				eq(exerciseAttempt.status, "completed"),
				sql`${exerciseAttempt.score} IS NOT NULL`,
				gte(exerciseAttempt.completedAt, olderCutoff),
				sql`${exerciseAttempt.completedAt} < ${recentCutoff}`
			)
		);

	if (recentAttempts.length < 3 || olderAttempts.length < 3) {
		return null;
	}

	const recentAvg =
		recentAttempts.reduce((sum, a) => sum + (a.score ?? 0), 0) / recentAttempts.length;
	const olderAvg = olderAttempts.reduce((sum, a) => sum + (a.score ?? 0), 0) / olderAttempts.length;

	const decline = olderAvg - recentAvg;

	if (decline >= INTERVENTION_THRESHOLDS.declinePoints) {
		let severity: InterventionSeverity = INTERVENTION_SEVERITY.medium;
		if (decline >= 25) {
			severity = INTERVENTION_SEVERITY.high;
		}

		return {
			type: "rapid_decline",
			severity,
			triggerData: {
				metric: "score_decline",
				value: decline,
				threshold: INTERVENTION_THRESHOLDS.declinePoints,
				context: {
					recentAvg,
					olderAvg,
					recentCount: recentAttempts.length,
					olderCount: olderAttempts.length,
				},
			},
		};
	}

	return null;
}

/**
 * Detect erratic performance intervention.
 * Triggers when user has high variance in scores.
 */
async function detectErraticPerformance(
	userId: string,
	moduleId: string
): Promise<DetectedIntervention | null> {
	// Get performance summary with std deviation
	const [summary] = await db
		.select()
		.from(performanceSummary)
		.where(
			and(
				eq(performanceSummary.userId, userId),
				eq(performanceSummary.moduleId, moduleId),
				eq(performanceSummary.timeWindow, TIME_WINDOWS.last30Days)
			)
		)
		.orderBy(desc(performanceSummary.computedAt))
		.limit(1);

	if (!summary || !summary.scoreStdDeviation || summary.totalExercises < 5) {
		return null;
	}

	const stdDev = Number.parseFloat(summary.scoreStdDeviation);

	if (stdDev >= INTERVENTION_THRESHOLDS.erraticVariance) {
		return {
			type: "erratic_performance",
			severity: INTERVENTION_SEVERITY.low,
			triggerData: {
				metric: "score_std_deviation",
				value: stdDev,
				threshold: INTERVENTION_THRESHOLDS.erraticVariance,
				context: {
					totalExercises: summary.totalExercises,
					avgScore: summary.avgScore ? Number.parseFloat(summary.avgScore) : null,
				},
			},
		};
	}

	return null;
}

/**
 * Detect long absence intervention.
 * Triggers when user hasn't been active for extended period.
 */
async function detectLongAbsence(userId: string): Promise<DetectedIntervention | null> {
	const [lastAttempt] = await db
		.select({ completedAt: exerciseAttempt.completedAt })
		.from(exerciseAttempt)
		.where(and(eq(exerciseAttempt.userId, userId), eq(exerciseAttempt.status, "completed")))
		.orderBy(desc(exerciseAttempt.completedAt))
		.limit(1);

	if (!lastAttempt?.completedAt) {
		return null;
	}

	const daysSinceActivity =
		(Date.now() - lastAttempt.completedAt.getTime()) / (24 * 60 * 60 * 1000);

	if (daysSinceActivity >= INTERVENTION_THRESHOLDS.absenceDays) {
		let severity: InterventionSeverity = INTERVENTION_SEVERITY.low;
		if (daysSinceActivity >= 14) {
			severity = INTERVENTION_SEVERITY.medium;
		}
		if (daysSinceActivity >= 30) {
			severity = INTERVENTION_SEVERITY.high;
		}

		return {
			type: "long_absence",
			severity,
			triggerData: {
				metric: "days_since_activity",
				value: Math.floor(daysSinceActivity),
				threshold: INTERVENTION_THRESHOLDS.absenceDays,
			},
		};
	}

	return null;
}

/**
 * Check if an active intervention already exists.
 */
async function hasActiveIntervention(
	userId: string,
	moduleId: string | null,
	type: InterventionType
): Promise<boolean> {
	const conditions = [
		eq(intervention.userId, userId),
		eq(intervention.interventionType, type),
		sql`${intervention.status} IN ('pending', 'active')`,
	];

	if (moduleId) {
		conditions.push(eq(intervention.moduleId, moduleId));
	}

	const [existing] = await db
		.select({ id: intervention.id })
		.from(intervention)
		.where(and(...conditions))
		.limit(1);

	return !!existing;
}

/**
 * Create an intervention record.
 */
async function createIntervention(
	userId: string,
	moduleId: string | null,
	detected: DetectedIntervention
): Promise<string> {
	const createdRows = await db
		.insert(intervention)
		.values({
			userId,
			moduleId,
			interventionType: detected.type,
			severity: detected.severity,
			triggerData: detected.triggerData,
			actionsTaken: [],
			status: "pending",
		})
		.returning({ id: intervention.id });

	const created = createdRows[0];
	if (!created) {
		throw new Error("Failed to create intervention");
	}

	logger.info(
		{
			userId,
			moduleId,
			type: detected.type,
			severity: detected.severity,
		},
		"Intervention created"
	);

	return created.id;
}

/**
 * Detect all interventions for a user/module.
 */
export async function detectInterventions(
	userId: string,
	moduleId: string
): Promise<DetectedIntervention[]> {
	const detected: DetectedIntervention[] = [];

	// Run all detection functions in parallel
	const [lowPerf, plateau, decline, erratic] = await Promise.all([
		detectLowPerformance(userId, moduleId),
		detectPlateau(userId, moduleId),
		detectRapidDecline(userId, moduleId),
		detectErraticPerformance(userId, moduleId),
	]);

	if (lowPerf) detected.push(lowPerf);
	if (plateau) detected.push(plateau);
	if (decline) detected.push(decline);
	if (erratic) detected.push(erratic);

	return detected;
}

/**
 * Detect user-level interventions (not module-specific).
 */
export async function detectUserInterventions(userId: string): Promise<DetectedIntervention[]> {
	const detected: DetectedIntervention[] = [];

	const absence = await detectLongAbsence(userId);
	if (absence) detected.push(absence);

	return detected;
}

/**
 * Process interventions for a user/module.
 * Creates new interventions if none exist for detected issues.
 */
export async function processInterventions(
	userId: string,
	moduleId: string
): Promise<{ created: number; skipped: number }> {
	const detected = await detectInterventions(userId, moduleId);

	let created = 0;
	let skipped = 0;

	for (const intervention of detected) {
		const exists = await hasActiveIntervention(userId, moduleId, intervention.type);

		if (exists) {
			skipped++;
			continue;
		}

		await createIntervention(userId, moduleId, intervention);
		created++;
	}

	return { created, skipped };
}

/**
 * Process user-level interventions.
 */
export async function processUserInterventions(
	userId: string
): Promise<{ created: number; skipped: number }> {
	const detected = await detectUserInterventions(userId);

	let created = 0;
	let skipped = 0;

	for (const intervention of detected) {
		const exists = await hasActiveIntervention(userId, null, intervention.type);

		if (exists) {
			skipped++;
			continue;
		}

		await createIntervention(userId, null, intervention);
		created++;
	}

	return { created, skipped };
}

/**
 * Resolve an intervention.
 */
export async function resolveIntervention(
	interventionId: string,
	resolutionType: "improved" | "user_dismissed" | "timeout",
	postInterventionScore?: number
): Promise<void> {
	await db
		.update(intervention)
		.set({
			status: "resolved",
			resolvedAt: new Date(),
			resolutionType,
			postInterventionScore: postInterventionScore?.toString() ?? null,
			updatedAt: new Date(),
		})
		.where(eq(intervention.id, interventionId));

	logger.info({ interventionId, resolutionType, postInterventionScore }, "Intervention resolved");
}

/**
 * Get active interventions for a user.
 */
export async function getActiveInterventions(
	userId: string
): Promise<Array<typeof intervention.$inferSelect>> {
	return db
		.select()
		.from(intervention)
		.where(
			and(eq(intervention.userId, userId), sql`${intervention.status} IN ('pending', 'active')`)
		)
		.orderBy(desc(intervention.createdAt));
}

/**
 * Add an action to an intervention.
 */
export async function addInterventionAction(
	interventionId: string,
	action: string,
	details?: Record<string, unknown>
): Promise<void> {
	const [current] = await db
		.select({ actionsTaken: intervention.actionsTaken })
		.from(intervention)
		.where(eq(intervention.id, interventionId))
		.limit(1);

	if (!current) return;

	const actions = [
		...(current.actionsTaken ?? []),
		{
			action,
			timestamp: new Date().toISOString(),
			details,
		},
	];

	await db
		.update(intervention)
		.set({
			actionsTaken: actions,
			status: "active",
			updatedAt: new Date(),
		})
		.where(eq(intervention.id, interventionId));
}
