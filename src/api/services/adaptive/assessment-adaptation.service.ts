/**
 * Assessment Adaptation Service
 *
 * Processes assessment results to immediately adapt:
 * - Parses subscale scores
 * - Maps subscales to related modules
 * - Adjusts difficulty recommendations
 * - Creates adaptation log entries
 */

import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import {
	adaptationLog,
	adaptiveProfile,
	assessmentAttempt,
	assessmentType,
	module,
} from "../../db/schema";
import { logger } from "../../lib/logger";
import { DIFFICULTY_PARAMS, PERFORMANCE_THRESHOLDS } from "./constants";

interface SubscaleScore {
	subscale: string;
	rawScore: number;
	scaledScore?: number;
	interpretation?: string;
}

interface AdaptationResult {
	moduleSlug: string;
	adaptationType: string;
	previousDifficulty: number;
	newDifficulty: number;
	reason: string;
}

/**
 * Map subscale names to module slugs.
 * This mapping connects assessment subscales to the training modules
 * that can improve those specific skills.
 */
const SUBSCALE_TO_MODULE_MAP: Record<string, string[]> = {
	// MDMQ subscales -> modules
	vigilance: ["attention-control", "detail-analysis"],
	buck_passing: ["decision-ownership", "accountability"],
	procrastination: ["action-bias", "time-management"],
	hypervigilance: ["stress-management", "calm-decision-making"],

	// Watson-Glaser subscales -> modules
	inference: ["logical-inference", "assumption-detection"],
	recognition_of_assumptions: ["assumption-detection", "critical-analysis"],
	deduction: ["deductive-reasoning", "logical-inference"],
	interpretation: ["data-interpretation", "context-analysis"],
	evaluation_of_arguments: ["argument-evaluation", "evidence-weighing"],

	// CRT subscales -> modules
	cognitive_reflection: ["system-2-thinking", "impulse-control"],
	numeracy: ["quantitative-reasoning", "numerical-analysis"],

	// Generic subscales
	problem_solving: ["problem-decomposition", "solution-generation"],
	critical_thinking: ["critical-analysis", "logical-inference"],
	decision_quality: ["decision-frameworks", "outcome-analysis"],
};

/**
 * Calculate difficulty adjustment based on subscale score.
 * Low scores = easier content, high scores = harder content.
 */
function calculateDifficultyFromScore(rawScore: number, maxScore: number): number {
	const percentScore = (rawScore / maxScore) * 100;

	// Map percentage to difficulty (1-100)
	// Low performers get easier content, high performers get harder content
	if (percentScore < 25) {
		return 25; // Struggling - start easy
	}
	if (percentScore < 50) {
		return 40; // Below average - moderately easy
	}
	if (percentScore < 75) {
		return 60; // Average - moderate difficulty
	}
	if (percentScore < 90) {
		return 75; // Above average - challenging
	}
	return 90; // High performer - very challenging
}

/**
 * Get module ID from slug.
 */
async function getModuleIdBySlug(slug: string): Promise<string | null> {
	const [mod] = await db
		.select({ id: module.id })
		.from(module)
		.where(and(eq(module.slug, slug), eq(module.active, true)))
		.limit(1);

	return mod?.id ?? null;
}

/**
 * Get assessment type with subscale configuration.
 */
async function getAssessmentTypeById(
	assessmentTypeId: string
): Promise<typeof assessmentType.$inferSelect | null> {
	const [type] = await db
		.select()
		.from(assessmentType)
		.where(eq(assessmentType.id, assessmentTypeId))
		.limit(1);

	return type ?? null;
}

/**
 * Update adaptive profile with assessment-based difficulty.
 */
async function updateProfileFromAssessment(
	userId: string,
	moduleId: string,
	moduleSlug: string,
	recommendedDifficulty: number,
	reason: string
): Promise<AdaptationResult | null> {
	// Get current profile
	const [existing] = await db
		.select()
		.from(adaptiveProfile)
		.where(and(eq(adaptiveProfile.userId, userId), eq(adaptiveProfile.moduleId, moduleId)))
		.limit(1);

	const previousDifficulty = existing?.recommendedDifficulty ?? 50;

	// Only update if the assessment suggests a different difficulty
	const difficultyChange = Math.abs(recommendedDifficulty - previousDifficulty);
	if (difficultyChange < 5) {
		return null; // Not significant enough to change
	}

	// Blend assessment result with existing profile (60% assessment, 40% existing)
	const blendedDifficulty = Math.round(recommendedDifficulty * 0.6 + previousDifficulty * 0.4);

	// Clamp to valid range
	const finalDifficulty = Math.max(
		DIFFICULTY_PARAMS.minDifficulty,
		Math.min(DIFFICULTY_PARAMS.maxDifficulty, blendedDifficulty)
	);

	if (existing) {
		// Update existing profile
		await db
			.update(adaptiveProfile)
			.set({
				recommendedDifficulty: finalDifficulty,
				lastAdaptationTriggers: [
					{
						trigger: "assessment_result",
						value: recommendedDifficulty,
						action: "adjusted_difficulty",
						timestamp: new Date().toISOString(),
					},
				],
				lastComputedAt: new Date(),
				updatedAt: new Date(),
			})
			.where(eq(adaptiveProfile.id, existing.id));
	} else {
		// Create new profile
		await db.insert(adaptiveProfile).values({
			userId,
			moduleId,
			recommendedDifficulty: finalDifficulty,
			needsSupport: recommendedDifficulty < PERFORMANCE_THRESHOLDS.lowPerformance,
			isExcelling: recommendedDifficulty > PERFORMANCE_THRESHOLDS.excellingThreshold,
			isPlateaued: false,
			crossModuleBoost: 0,
			hasMinimumData: false,
			exerciseCount: 0,
			lastAdaptationTriggers: [
				{
					trigger: "assessment_result",
					value: recommendedDifficulty,
					action: "initial_difficulty_set",
					timestamp: new Date().toISOString(),
				},
			],
			lastComputedAt: new Date(),
		});
	}

	return {
		moduleSlug,
		adaptationType: "difficulty_adjustment",
		previousDifficulty,
		newDifficulty: finalDifficulty,
		reason,
	};
}

/**
 * Process assessment result and adapt modules.
 * Called immediately after an assessment is completed.
 */
export async function processAssessmentAdaptation(
	assessmentAttemptId: string
): Promise<AdaptationResult[]> {
	// Get the assessment attempt
	const [attempt] = await db
		.select()
		.from(assessmentAttempt)
		.where(eq(assessmentAttempt.id, assessmentAttemptId))
		.limit(1);

	if (!attempt || attempt.status !== "completed") {
		logger.warn({ assessmentAttemptId }, "Assessment not found or not completed");
		return [];
	}

	// Get assessment type configuration
	const type = await getAssessmentTypeById(attempt.assessmentTypeId);
	if (!type) {
		logger.warn({ assessmentTypeId: attempt.assessmentTypeId }, "Assessment type not found");
		return [];
	}

	const subscaleScores = (attempt.subscaleScores ?? []) as SubscaleScore[];
	const subscaleConfig = (type.subscales ?? []) as Array<{
		name: string;
		description: string;
		maxScore: number;
	}>;

	const results: AdaptationResult[] = [];

	// Process each subscale score
	for (const score of subscaleScores) {
		// Find max score for this subscale
		const config = subscaleConfig.find((s) => s.name === score.subscale);
		const maxScore = config?.maxScore ?? 100;

		// Calculate recommended difficulty based on score
		const recommendedDifficulty = calculateDifficultyFromScore(score.rawScore, maxScore);

		// Get related modules for this subscale
		const normalizedSubscale = score.subscale.toLowerCase().replace(/\s+/g, "_");
		const relatedModuleSlugs = SUBSCALE_TO_MODULE_MAP[normalizedSubscale] ?? [];

		// Update each related module
		for (const moduleSlug of relatedModuleSlugs) {
			const moduleId = await getModuleIdBySlug(moduleSlug);
			if (!moduleId) continue;

			const result = await updateProfileFromAssessment(
				attempt.userId,
				moduleId,
				moduleSlug,
				recommendedDifficulty,
				`Assessment ${type.slug} subscale ${score.subscale}: ${score.rawScore}/${maxScore}`
			);

			if (result) {
				results.push(result);

				// Log adaptation
				await db.insert(adaptationLog).values({
					userId: attempt.userId,
					moduleId,
					adaptationType: "assessment_triggered",
					previousValue: { difficulty: result.previousDifficulty },
					newValue: { difficulty: result.newDifficulty },
					reason: result.reason,
					triggerSource: `assessment:${type.slug}`,
				});
			}
		}
	}

	// Also process overall score if no subscales
	if (subscaleScores.length === 0 && attempt.rawScore !== null) {
		const percentScore = (attempt.rawScore / type.maxScore) * 100;
		const recommendedDifficulty = calculateDifficultyFromScore(attempt.rawScore, type.maxScore);

		// Get modules related to this assessment type
		const typeModulesMap: Record<string, string[]> = {
			watson_glaser: ["logical-inference", "argument-evaluation", "assumption-detection"],
			mdmq: ["decision-frameworks", "stress-management", "action-bias"],
			crt: ["system-2-thinking", "impulse-control"],
		};

		const relatedModuleSlugs = typeModulesMap[type.slug] ?? [];

		for (const moduleSlug of relatedModuleSlugs) {
			const moduleId = await getModuleIdBySlug(moduleSlug);
			if (!moduleId) continue;

			const result = await updateProfileFromAssessment(
				attempt.userId,
				moduleId,
				moduleSlug,
				recommendedDifficulty,
				`Assessment ${type.slug} overall: ${attempt.rawScore}/${type.maxScore} (${Math.round(percentScore)}%)`
			);

			if (result) {
				results.push(result);
			}
		}
	}

	// Update the assessment attempt with triggered adaptations
	if (results.length > 0) {
		await db
			.update(assessmentAttempt)
			.set({
				adaptationsTriggered: results.map((r) => ({
					moduleSlug: r.moduleSlug,
					adaptationType: r.adaptationType,
					value: r.newDifficulty,
				})),
			})
			.where(eq(assessmentAttempt.id, assessmentAttemptId));
	}

	logger.info(
		{
			assessmentAttemptId,
			assessmentType: type.slug,
			adaptationsCount: results.length,
		},
		"Assessment adaptation processed"
	);

	return results;
}

/**
 * Get assessment history for a user.
 */
export async function getAssessmentHistory(
	userId: string,
	limit: number = 10
): Promise<Array<typeof assessmentAttempt.$inferSelect>> {
	return db
		.select()
		.from(assessmentAttempt)
		.where(and(eq(assessmentAttempt.userId, userId), eq(assessmentAttempt.status, "completed")))
		.orderBy(assessmentAttempt.completedAt)
		.limit(limit);
}

/**
 * Check if user can take an assessment (based on frequency).
 */
export async function canTakeAssessment(
	userId: string,
	assessmentTypeSlug: string
): Promise<{ canTake: boolean; nextAvailableDate: Date | null; reason: string | null }> {
	// Get assessment type
	const [type] = await db
		.select()
		.from(assessmentType)
		.where(eq(assessmentType.slug, assessmentTypeSlug))
		.limit(1);

	if (!type) {
		return { canTake: false, nextAvailableDate: null, reason: "Assessment type not found" };
	}

	// Get last completed attempt
	const [lastAttempt] = await db
		.select()
		.from(assessmentAttempt)
		.where(
			and(
				eq(assessmentAttempt.userId, userId),
				eq(assessmentAttempt.assessmentTypeId, type.id),
				eq(assessmentAttempt.status, "completed")
			)
		)
		.orderBy(assessmentAttempt.completedAt)
		.limit(1);

	if (!lastAttempt?.completedAt) {
		return { canTake: true, nextAvailableDate: null, reason: null };
	}

	const daysSinceLastAttempt =
		(Date.now() - lastAttempt.completedAt.getTime()) / (24 * 60 * 60 * 1000);

	if (daysSinceLastAttempt >= type.frequencyDays) {
		return { canTake: true, nextAvailableDate: null, reason: null };
	}

	const nextAvailableDate = new Date(
		lastAttempt.completedAt.getTime() + type.frequencyDays * 24 * 60 * 60 * 1000
	);

	return {
		canTake: false,
		nextAvailableDate,
		reason: `Assessment can only be taken every ${type.frequencyDays} days`,
	};
}

/**
 * Compare assessment progress over time.
 */
export async function getAssessmentProgress(
	userId: string,
	assessmentTypeSlug: string
): Promise<{
	attempts: Array<{
		date: Date;
		rawScore: number;
		percentileRank: number | null;
		subscaleScores: SubscaleScore[];
	}>;
	improvement: number | null;
}> {
	const [type] = await db
		.select()
		.from(assessmentType)
		.where(eq(assessmentType.slug, assessmentTypeSlug))
		.limit(1);

	if (!type) {
		return { attempts: [], improvement: null };
	}

	const attempts = await db
		.select()
		.from(assessmentAttempt)
		.where(
			and(
				eq(assessmentAttempt.userId, userId),
				eq(assessmentAttempt.assessmentTypeId, type.id),
				eq(assessmentAttempt.status, "completed")
			)
		)
		.orderBy(assessmentAttempt.completedAt);

	if (attempts.length === 0) {
		return { attempts: [], improvement: null };
	}

	const formattedAttempts = attempts.map((a) => ({
		date: a.completedAt as Date,
		rawScore: a.rawScore ?? 0,
		percentileRank: a.percentileRank,
		subscaleScores: (a.subscaleScores ?? []) as SubscaleScore[],
	}));

	// Calculate improvement (first vs last attempt)
	let improvement: number | null = null;
	if (attempts.length >= 2) {
		const firstAttempt = attempts[0];
		const lastAttempt = attempts[attempts.length - 1];
		if (firstAttempt && lastAttempt) {
			const first = firstAttempt.rawScore ?? 0;
			const last = lastAttempt.rawScore ?? 0;
			improvement = last - first;
		}
	}

	return { attempts: formattedAttempts, improvement };
}
