/**
 * Recommendation Service
 *
 * Provides exercise and module recommendations based on:
 * - FSRS spaced repetition (exercises due for review)
 * - Zone of Proximal Development (ZPD) targeting
 * - Growth area prioritization
 * - New content discovery
 */

import { and, eq, gte, lte, notInArray, sql } from "drizzle-orm";
import { db } from "../../db";
import {
	adaptiveProfile,
	exercise,
	exerciseAttempt,
	exerciseFsrsState,
	module,
	moduleProgress,
} from "../../db/schema";
import { logger } from "../../lib/logger";
import type { ExerciseRecommendation, ModuleRecommendation } from "../../lib/validations/adaptive";
import { DIFFICULTY_PARAMS, PERFORMANCE_THRESHOLDS } from "./constants";
import { getDueExercises } from "./fsrs.service";

// ============================================================================
// Types
// ============================================================================

interface RecommendExercisesOptions {
	userId: string;
	limit: number;
	moduleSlug?: string;
	includeDue?: boolean;
	includeNew?: boolean;
}

interface RecommendModulesOptions {
	userId: string;
	limit: number;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Calculate Zone of Proximal Development (ZPD) target difficulty.
 * ZPD is the sweet spot between too easy and too hard.
 * We target difficulty +1 level above current average.
 */
function calculateZpdTarget(
	recommendedDifficulty: number | null,
	avgScore: number | null
): { min: number; max: number; ideal: number } {
	const base = recommendedDifficulty ?? 50;

	// If user is excelling, push harder
	const adjustmentFactor =
		avgScore !== null && avgScore >= PERFORMANCE_THRESHOLDS.excellingThreshold ? 1.2 : 1.0;

	// ZPD target is slightly above current level
	const ideal = Math.min(
		DIFFICULTY_PARAMS.maxDifficulty,
		Math.round(base * adjustmentFactor + DIFFICULTY_PARAMS.adjustmentStep)
	);

	// Allow a range for variety
	return {
		min: Math.max(DIFFICULTY_PARAMS.minDifficulty, ideal - 15),
		max: Math.min(DIFFICULTY_PARAMS.maxDifficulty, ideal + 10),
		ideal,
	};
}

/**
 * Get module ID from slug.
 */
async function getModuleIdFromSlug(slug: string): Promise<string | null> {
	const [result] = await db
		.select({ id: module.id })
		.from(module)
		.where(and(eq(module.slug, slug), eq(module.active, true)))
		.limit(1);

	return result?.id ?? null;
}

/**
 * Get recently completed exercise IDs for exclusion.
 * Excludes exercises completed in the last few days to ensure variety.
 */
async function getRecentlyCompletedExerciseIds(
	userId: string,
	excludeDays: number = 3
): Promise<string[]> {
	const cutoff = new Date(Date.now() - excludeDays * 24 * 60 * 60 * 1000);

	const results = await db
		.selectDistinct({ exerciseId: exerciseAttempt.exerciseId })
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, userId),
				eq(exerciseAttempt.status, "completed"),
				gte(exerciseAttempt.completedAt, cutoff)
			)
		);

	return results.map((r) => r.exerciseId);
}

// ============================================================================
// Exercise Recommendations
// ============================================================================

/**
 * Get recommended exercises for a user.
 * Priority order:
 * 1. FSRS due exercises (spaced repetition review)
 * 2. ZPD-matched exercises in growth areas
 * 3. New exercises the user hasn't tried
 */
export async function getExerciseRecommendations(
	options: RecommendExercisesOptions
): Promise<ExerciseRecommendation[]> {
	const { userId, limit, moduleSlug, includeDue = true, includeNew = true } = options;

	logger.debug({ userId, limit, moduleSlug }, "Generating exercise recommendations");

	const recommendations: ExerciseRecommendation[] = [];
	const addedExerciseIds = new Set<string>();

	// Get module filter if specified
	let moduleId: string | null = null;
	if (moduleSlug) {
		moduleId = await getModuleIdFromSlug(moduleSlug);
		if (!moduleId) {
			logger.warn({ moduleSlug }, "Module not found for recommendations");
			return [];
		}
	}

	// Get user's adaptive profiles for ZPD calculation
	const profiles = await db
		.select()
		.from(adaptiveProfile)
		.where(eq(adaptiveProfile.userId, userId));

	const profileMap = new Map(profiles.map((p) => [p.moduleId, p]));

	// Get module info
	const modules = await db.select().from(module).where(eq(module.active, true));
	const moduleMap = new Map(modules.map((m) => [m.id, m]));

	// Get recently completed exercises to exclude (for variety)
	const recentExerciseIds = await getRecentlyCompletedExerciseIds(userId);

	// 1. FSRS Due Exercises (highest priority)
	if (includeDue) {
		const dueExercises = await getDueExercises(
			userId,
			moduleId ?? undefined,
			Math.ceil(limit * 0.4) // Up to 40% due exercises
		);

		for (const due of dueExercises) {
			if (addedExerciseIds.has(due.exerciseId)) continue;

			const mod = moduleMap.get(due.exercise.moduleId);
			if (!mod) continue;

			recommendations.push({
				exerciseId: due.exerciseId,
				exerciseSlug: due.exercise.slug,
				exerciseTitle: due.exercise.title,
				moduleId: due.exercise.moduleId,
				moduleSlug: mod.slug,
				moduleName: mod.name,
				difficulty: due.exercise.difficultyScore,
				level: due.exercise.level,
				reason: "due_for_review",
				priority: 100 - Math.min(due.overdueDays, 30), // More overdue = higher priority
				dueDate: due.due,
				overdueDays: due.overdueDays,
			});

			addedExerciseIds.add(due.exerciseId);
		}
	}

	// 2. ZPD-matched exercises in growth areas
	// Find modules where user needs support or has low scores
	const growthModuleIds = profiles
		.filter((p) => p.needsSupport || (p.weightedScore && Number.parseFloat(p.weightedScore) < 60))
		.map((p) => p.moduleId);

	if (growthModuleIds.length > 0 && recommendations.length < limit) {
		const targetModules = moduleId ? [moduleId] : growthModuleIds.slice(0, 3);

		for (const targetModuleId of targetModules) {
			if (recommendations.length >= limit) break;

			const profile = profileMap.get(targetModuleId);
			const zpd = calculateZpdTarget(
				profile?.recommendedDifficulty ?? null,
				profile?.weightedScore ? Number.parseFloat(profile.weightedScore) : null
			);

			// Get exercises in ZPD range that user hasn't done recently
			const zpdExercises = await db
				.select()
				.from(exercise)
				.where(
					and(
						eq(exercise.moduleId, targetModuleId),
						eq(exercise.active, true),
						gte(exercise.difficultyScore, zpd.min),
						lte(exercise.difficultyScore, zpd.max),
						recentExerciseIds.length > 0 ? notInArray(exercise.id, recentExerciseIds) : undefined
					)
				)
				.orderBy(
					// Prioritize exercises closest to ideal ZPD
					sql`abs(${exercise.difficultyScore} - ${zpd.ideal})`
				)
				.limit(Math.ceil((limit - recommendations.length) / targetModules.length));

			const mod = moduleMap.get(targetModuleId);
			if (!mod) continue;

			for (const ex of zpdExercises) {
				if (addedExerciseIds.has(ex.id)) continue;

				recommendations.push({
					exerciseId: ex.id,
					exerciseSlug: ex.slug,
					exerciseTitle: ex.title,
					moduleId: ex.moduleId,
					moduleSlug: mod.slug,
					moduleName: mod.name,
					difficulty: ex.difficultyScore,
					level: ex.level,
					reason: growthModuleIds.includes(targetModuleId) ? "growth_area" : "zpd_match",
					priority: 80 - Math.abs(ex.difficultyScore - zpd.ideal), // Closer to ideal = higher priority
					estimatedDurationSeconds: ex.estimatedDurationSeconds ?? undefined,
				});

				addedExerciseIds.add(ex.id);
			}
		}
	}

	// 3. New exercises (content discovery)
	if (includeNew && recommendations.length < limit) {
		// Find exercises user has never attempted
		const attemptedExerciseIds = await db
			.selectDistinct({ exerciseId: exerciseAttempt.exerciseId })
			.from(exerciseAttempt)
			.where(eq(exerciseAttempt.userId, userId));

		const attemptedSet = new Set(attemptedExerciseIds.map((r) => r.exerciseId));

		const newExercisesQuery = db
			.select()
			.from(exercise)
			.where(
				and(
					eq(exercise.active, true),
					moduleId ? eq(exercise.moduleId, moduleId) : undefined,
					attemptedSet.size > 0 ? notInArray(exercise.id, Array.from(attemptedSet)) : undefined
				)
			)
			.orderBy(exercise.level, exercise.difficultyScore)
			.limit(limit - recommendations.length);

		const newExercises = await newExercisesQuery;

		for (const ex of newExercises) {
			if (addedExerciseIds.has(ex.id)) continue;

			const mod = moduleMap.get(ex.moduleId);
			if (!mod) continue;

			recommendations.push({
				exerciseId: ex.id,
				exerciseSlug: ex.slug,
				exerciseTitle: ex.title,
				moduleId: ex.moduleId,
				moduleSlug: mod.slug,
				moduleName: mod.name,
				difficulty: ex.difficultyScore,
				level: ex.level,
				reason: "new_content",
				priority: 60 - ex.level * 5, // Lower levels first for new content
				estimatedDurationSeconds: ex.estimatedDurationSeconds ?? undefined,
			});

			addedExerciseIds.add(ex.id);
		}
	}

	// Sort by priority (highest first) and return limited results
	recommendations.sort((a, b) => b.priority - a.priority);

	logger.debug(
		{
			userId,
			totalRecommendations: recommendations.length,
			byReason: {
				due: recommendations.filter((r) => r.reason === "due_for_review").length,
				zpd: recommendations.filter((r) => r.reason === "zpd_match").length,
				growth: recommendations.filter((r) => r.reason === "growth_area").length,
				new: recommendations.filter((r) => r.reason === "new_content").length,
			},
		},
		"Exercise recommendations generated"
	);

	return recommendations.slice(0, limit);
}

// ============================================================================
// Module Recommendations
// ============================================================================

/**
 * Get recommended modules for a user to focus on.
 * Priority order:
 * 1. Growth areas (modules needing improvement)
 * 2. Modules with in-progress work
 * 3. New modules to explore
 */
export async function getModuleRecommendations(
	options: RecommendModulesOptions
): Promise<ModuleRecommendation[]> {
	const { userId, limit } = options;

	logger.debug({ userId, limit }, "Generating module recommendations");

	const recommendations: ModuleRecommendation[] = [];
	const addedModuleIds = new Set<string>();

	// Get all active modules
	const allModules = await db
		.select()
		.from(module)
		.where(eq(module.active, true))
		.orderBy(module.displayOrder);

	const moduleMap = new Map(allModules.map((m) => [m.id, m]));

	// Get user's progress and profiles
	const [progressData, profileData, fsrsStats] = await Promise.all([
		db.select().from(moduleProgress).where(eq(moduleProgress.userId, userId)),
		db.select().from(adaptiveProfile).where(eq(adaptiveProfile.userId, userId)),
		// Count due exercises per module
		db
			.select({
				moduleId: exercise.moduleId,
				dueCount: sql<number>`count(*)`.as("due_count"),
			})
			.from(exerciseFsrsState)
			.innerJoin(exercise, eq(exerciseFsrsState.exerciseId, exercise.id))
			.where(and(eq(exerciseFsrsState.userId, userId), lte(exerciseFsrsState.due, new Date())))
			.groupBy(exercise.moduleId),
	]);

	const progressMap = new Map(progressData.map((p) => [p.moduleId, p]));
	const profileMap = new Map(profileData.map((p) => [p.moduleId, p]));
	const dueCountMap = new Map(fsrsStats.map((s) => [s.moduleId, s.dueCount]));

	// 1. Growth areas (modules needing support)
	const growthModules = profileData
		.filter((p) => p.needsSupport)
		.sort((a, b) => {
			const scoreA = a.weightedScore ? Number.parseFloat(a.weightedScore) : 100;
			const scoreB = b.weightedScore ? Number.parseFloat(b.weightedScore) : 100;
			return scoreA - scoreB; // Lowest score first
		});

	for (const profile of growthModules) {
		if (recommendations.length >= limit) break;
		if (addedModuleIds.has(profile.moduleId)) continue;

		const mod = moduleMap.get(profile.moduleId);
		const progress = progressMap.get(profile.moduleId);
		if (!mod) continue;

		const score = profile.weightedScore ? Number.parseFloat(profile.weightedScore) : undefined;

		recommendations.push({
			moduleId: profile.moduleId,
			moduleSlug: mod.slug,
			moduleName: mod.name,
			reason: "growth_area",
			score,
			exercisesDue: dueCountMap.get(profile.moduleId) ?? 0,
			exercisesAvailable: progress?.exercisesAvailable ?? mod.totalExercises,
			estimatedTimeMinutes: mod.estimatedDurationMinutes ?? undefined,
			gapAnalysis:
				score !== undefined
					? `Your score of ${Math.round(score)}% indicates room for growth. Focused practice here will strengthen your overall profile.`
					: "More practice in this area will help build your foundation.",
		});

		addedModuleIds.add(profile.moduleId);
	}

	// 2. Modules with in-progress work (continue momentum)
	const inProgressModules = progressData
		.filter((p) => p.status === "in_progress")
		.sort((a, b) => {
			// Most recent activity first
			const dateA = a.lastActivityAt?.getTime() ?? 0;
			const dateB = b.lastActivityAt?.getTime() ?? 0;
			return dateB - dateA;
		});

	for (const progress of inProgressModules) {
		if (recommendations.length >= limit) break;
		if (addedModuleIds.has(progress.moduleId)) continue;

		const mod = moduleMap.get(progress.moduleId);
		const profile = profileMap.get(progress.moduleId);
		if (!mod) continue;

		const score = profile?.weightedScore ? Number.parseFloat(profile.weightedScore) : undefined;

		recommendations.push({
			moduleId: progress.moduleId,
			moduleSlug: mod.slug,
			moduleName: mod.name,
			reason: "continue_progress",
			score,
			exercisesDue: dueCountMap.get(progress.moduleId) ?? 0,
			exercisesAvailable: progress.exercisesAvailable,
			estimatedTimeMinutes: mod.estimatedDurationMinutes ?? undefined,
			gapAnalysis: `You're ${Math.round(Number(progress.levelProgress) || 0)}% through level ${progress.currentLevel}. Keep the momentum going!`,
		});

		addedModuleIds.add(progress.moduleId);
	}

	// 3. Modules with exercises due for review
	for (const [moduleId, dueCount] of dueCountMap) {
		if (recommendations.length >= limit) break;
		if (addedModuleIds.has(moduleId)) continue;
		if (dueCount < 3) continue; // Only recommend if significant reviews needed

		const mod = moduleMap.get(moduleId);
		const profile = profileMap.get(moduleId);
		const progress = progressMap.get(moduleId);
		if (!mod) continue;

		const score = profile?.weightedScore ? Number.parseFloat(profile.weightedScore) : undefined;

		recommendations.push({
			moduleId,
			moduleSlug: mod.slug,
			moduleName: mod.name,
			reason: "review_needed",
			score,
			exercisesDue: dueCount,
			exercisesAvailable: progress?.exercisesAvailable ?? mod.totalExercises,
			estimatedTimeMinutes: Math.ceil(dueCount * 2), // ~2 min per exercise
			gapAnalysis: `You have ${dueCount} exercises due for review. Reviewing now will strengthen your retention.`,
		});

		addedModuleIds.add(moduleId);
	}

	// 4. New modules to explore
	for (const mod of allModules) {
		if (recommendations.length >= limit) break;
		if (addedModuleIds.has(mod.id)) continue;

		const progress = progressMap.get(mod.id);

		// Only include modules not started
		if (progress && progress.status !== "not_started") continue;

		recommendations.push({
			moduleId: mod.id,
			moduleSlug: mod.slug,
			moduleName: mod.name,
			reason: "new_module",
			exercisesDue: 0,
			exercisesAvailable: mod.totalExercises,
			estimatedTimeMinutes: mod.estimatedDurationMinutes ?? undefined,
			gapAnalysis: mod.shortDescription ?? `Explore ${mod.name} to expand your skills.`,
		});

		addedModuleIds.add(mod.id);
	}

	logger.debug(
		{
			userId,
			totalRecommendations: recommendations.length,
			byReason: {
				growth: recommendations.filter((r) => r.reason === "growth_area").length,
				continue: recommendations.filter((r) => r.reason === "continue_progress").length,
				review: recommendations.filter((r) => r.reason === "review_needed").length,
				new: recommendations.filter((r) => r.reason === "new_module").length,
			},
		},
		"Module recommendations generated"
	);

	return recommendations.slice(0, limit);
}
