/**
 * Daily Assignment Service
 *
 * Generates personalized daily exercise assignments based on:
 * - Module priorities (weak areas weighted higher)
 * - Difficulty matching to user's recommended level
 * - Spaced repetition (exclude recently completed)
 * - Variety (exclude yesterday's module)
 */

import { and, desc, eq, gte, inArray, ne, notInArray, sql } from "drizzle-orm";
import { db } from "../../db";
import {
	adaptiveProfile,
	dailyAssignment,
	exercise,
	exerciseAttempt,
	module,
	moduleProgress,
} from "../../db/schema";
import { logger } from "../../lib/logger";
import { DAILY_ASSIGNMENT, SPACED_REPETITION } from "./constants";

interface ModulePriority {
	moduleId: string;
	moduleSlug: string;
	weight: number;
	recommendedDifficulty: number;
	needsSupport: boolean;
}

interface AssignmentCandidate {
	exerciseId: string;
	moduleId: string;
	difficultyScore: number;
	level: number;
}

/**
 * Get yesterday's date as ISO string (YYYY-MM-DD).
 */
function getYesterdayDate(): string {
	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	return yesterday.toISOString().slice(0, 10);
}

/**
 * Get today's date as ISO string (YYYY-MM-DD).
 */
function getTodayDate(): string {
	return new Date().toISOString().slice(0, 10);
}

/**
 * Calculate exclusion date based on score (spaced repetition).
 */
function getExclusionDate(score: number): Date {
	let days: number;

	if (score >= 90) {
		days = SPACED_REPETITION.exclusionIntervals.mastered;
	} else if (score >= 70) {
		days = SPACED_REPETITION.exclusionIntervals.proficient;
	} else if (score >= 50) {
		days = SPACED_REPETITION.exclusionIntervals.developing;
	} else {
		days = SPACED_REPETITION.exclusionIntervals.struggling;
	}

	return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

/**
 * Get module priorities for a user.
 * Weak modules get higher weight.
 */
async function getModulePriorities(userId: string): Promise<ModulePriority[]> {
	// Get all modules the user has started
	const userModules = await db
		.select({
			moduleId: moduleProgress.moduleId,
			moduleSlug: module.slug,
			status: moduleProgress.status,
		})
		.from(moduleProgress)
		.innerJoin(module, eq(moduleProgress.moduleId, module.id))
		.where(and(eq(moduleProgress.userId, userId), ne(moduleProgress.status, "not_started")));

	if (userModules.length === 0) {
		// User hasn't started any modules - get all active modules
		const allModules = await db
			.select({ id: module.id, slug: module.slug })
			.from(module)
			.where(eq(module.active, true));

		return allModules.map((m) => ({
			moduleId: m.id,
			moduleSlug: m.slug,
			weight: DAILY_ASSIGNMENT.normalModuleWeight,
			recommendedDifficulty: 50,
			needsSupport: false,
		}));
	}

	// Get adaptive profiles for these modules
	const moduleIds = userModules.map((m) => m.moduleId);

	const profiles = await db
		.select()
		.from(adaptiveProfile)
		.where(and(eq(adaptiveProfile.userId, userId), inArray(adaptiveProfile.moduleId, moduleIds)));

	const profileMap = new Map(profiles.map((p) => [p.moduleId, p]));

	return userModules.map((m) => {
		const profile = profileMap.get(m.moduleId);

		// Weak modules get higher weight
		const weight = profile?.needsSupport
			? DAILY_ASSIGNMENT.weakModuleWeight
			: DAILY_ASSIGNMENT.normalModuleWeight;

		return {
			moduleId: m.moduleId,
			moduleSlug: m.moduleSlug,
			weight,
			recommendedDifficulty: profile?.recommendedDifficulty ?? 50,
			needsSupport: profile?.needsSupport ?? false,
		};
	});
}

/**
 * Get yesterday's assignment module to exclude for variety.
 */
async function getYesterdaysModuleId(userId: string): Promise<string | null> {
	if (!DAILY_ASSIGNMENT.excludeYesterdaysModule) {
		return null;
	}

	const yesterday = getYesterdayDate();

	const [yesterdaysAssignment] = await db
		.select({ moduleId: dailyAssignment.moduleId })
		.from(dailyAssignment)
		.where(
			and(
				eq(dailyAssignment.userId, userId),
				eq(dailyAssignment.assignedDate, yesterday),
				eq(dailyAssignment.assignmentType, "daily_featured")
			)
		)
		.limit(1);

	return yesterdaysAssignment?.moduleId ?? null;
}

/**
 * Get recently completed exercises to exclude (spaced repetition).
 */
async function getRecentlyCompletedExercises(userId: string): Promise<Set<string>> {
	// Get exercises completed in the default exclusion window
	const cutoffDate = new Date(
		Date.now() - SPACED_REPETITION.defaultExclusionDays * 24 * 60 * 60 * 1000
	);

	const recent = await db
		.select({
			exerciseId: exerciseAttempt.exerciseId,
			score: exerciseAttempt.score,
			completedAt: exerciseAttempt.completedAt,
		})
		.from(exerciseAttempt)
		.where(
			and(
				eq(exerciseAttempt.userId, userId),
				eq(exerciseAttempt.status, "completed"),
				gte(exerciseAttempt.completedAt, cutoffDate)
			)
		)
		.orderBy(desc(exerciseAttempt.completedAt));

	const excluded = new Set<string>();

	for (const attempt of recent) {
		if (!attempt.completedAt) continue;

		const score = attempt.score ?? 0;
		const exclusionDate = getExclusionDate(score);

		if (attempt.completedAt >= exclusionDate) {
			excluded.add(attempt.exerciseId);
		}
	}

	return excluded;
}

/**
 * Select a module using weighted random selection.
 */
function selectWeightedModule(
	priorities: ModulePriority[],
	excludeModuleId: string | null
): ModulePriority | null {
	// Filter out excluded module
	let candidates = excludeModuleId
		? priorities.filter((p) => p.moduleId !== excludeModuleId)
		: priorities;

	// If all modules excluded, use original list
	if (candidates.length === 0) {
		candidates = priorities;
	}

	if (candidates.length === 0) {
		return null;
	}

	// Calculate total weight
	const totalWeight = candidates.reduce((sum, p) => sum + p.weight, 0);

	// Random selection
	let random = Math.random() * totalWeight;

	for (const candidate of candidates) {
		random -= candidate.weight;
		if (random <= 0) {
			return candidate;
		}
	}

	// Fallback to first candidate
	return candidates[0] ?? null;
}

/**
 * Analysis exercise types that should be excluded from daily assignments.
 * Analysis exercises are premium-only and on-demand.
 */
const ANALYSIS_TYPES = ["causal_analysis", "guided_analysis"] as const;

/**
 * Find a suitable exercise for the selected module.
 */
async function findExercise(
	moduleId: string,
	recommendedDifficulty: number,
	excludeExerciseIds: Set<string>
): Promise<AssignmentCandidate | null> {
	// Get exercises at or near the recommended difficulty
	const difficultyRange = 15; // +/- 15 from recommended

	const candidates = await db
		.select({
			id: exercise.id,
			moduleId: exercise.moduleId,
			difficultyScore: exercise.difficultyScore,
			level: exercise.level,
		})
		.from(exercise)
		.where(
			and(
				eq(exercise.moduleId, moduleId),
				eq(exercise.active, true),
				// Exclude analysis types - they are premium-only and on-demand
				notInArray(exercise.exerciseType, [...ANALYSIS_TYPES]),
				gte(exercise.difficultyScore, Math.max(1, recommendedDifficulty - difficultyRange)),
				sql`${exercise.difficultyScore} <= ${Math.min(100, recommendedDifficulty + difficultyRange)}`
			)
		);

	// Filter out excluded exercises
	const available = candidates.filter((c) => !excludeExerciseIds.has(c.id));

	if (available.length === 0) {
		// If no exercises in range, get any exercise from the module
		const [fallback] = await db
			.select({
				id: exercise.id,
				moduleId: exercise.moduleId,
				difficultyScore: exercise.difficultyScore,
				level: exercise.level,
			})
			.from(exercise)
			.where(
				and(
					eq(exercise.moduleId, moduleId),
					eq(exercise.active, true),
					// Exclude analysis types
					notInArray(exercise.exerciseType, [...ANALYSIS_TYPES])
				)
			)
			.limit(1);

		if (!fallback) return null;

		return {
			exerciseId: fallback.id,
			moduleId: fallback.moduleId,
			difficultyScore: fallback.difficultyScore,
			level: fallback.level,
		};
	}

	// Sort by closeness to recommended difficulty
	available.sort(
		(a, b) =>
			Math.abs(a.difficultyScore - recommendedDifficulty) -
			Math.abs(b.difficultyScore - recommendedDifficulty)
	);

	// Pick randomly from top 3 closest matches for variety
	const topCandidates = available.slice(0, 3);
	const selected = topCandidates[Math.floor(Math.random() * topCandidates.length)];

	if (!selected) return null;

	return {
		exerciseId: selected.id,
		moduleId: selected.moduleId,
		difficultyScore: selected.difficultyScore,
		level: selected.level,
	};
}

/**
 * Generate daily assignment for a user.
 */
export async function generateDailyAssignment(
	userId: string
): Promise<typeof dailyAssignment.$inferSelect | null> {
	const today = getTodayDate();

	// Check if assignment already exists for today
	const [existing] = await db
		.select()
		.from(dailyAssignment)
		.where(
			and(
				eq(dailyAssignment.userId, userId),
				eq(dailyAssignment.assignedDate, today),
				eq(dailyAssignment.assignmentType, "daily_featured")
			)
		)
		.limit(1);

	if (existing) {
		logger.debug({ userId, assignmentId: existing.id }, "Daily assignment already exists");
		return existing;
	}

	// Get module priorities
	const priorities = await getModulePriorities(userId);

	if (priorities.length === 0) {
		logger.warn({ userId }, "No modules available for assignment");
		return null;
	}

	// Get yesterday's module to exclude
	const yesterdaysModuleId = await getYesterdaysModuleId(userId);

	// Get recently completed exercises to exclude
	const excludedExercises = await getRecentlyCompletedExercises(userId);

	// Select module
	const selectedModule = selectWeightedModule(priorities, yesterdaysModuleId);

	if (!selectedModule) {
		logger.warn({ userId }, "Could not select module for assignment");
		return null;
	}

	// Find exercise
	const selectedExercise = await findExercise(
		selectedModule.moduleId,
		selectedModule.recommendedDifficulty,
		excludedExercises
	);

	if (!selectedExercise) {
		logger.warn({ userId, moduleId: selectedModule.moduleId }, "No exercise available");
		return null;
	}

	// Create assignment
	const expiresAt = new Date();
	expiresAt.setDate(expiresAt.getDate() + 1);
	expiresAt.setHours(23, 59, 59, 999);

	const createdRows = await db
		.insert(dailyAssignment)
		.values({
			userId,
			exerciseId: selectedExercise.exerciseId,
			moduleId: selectedExercise.moduleId,
			assignedDate: today,
			assignmentType: "daily_featured",
			status: "pending",
			expiresAt,
		})
		.returning();

	const created = createdRows[0];
	if (!created) {
		logger.error({ userId }, "Failed to create daily assignment");
		return null;
	}

	logger.info(
		{
			userId,
			assignmentId: created.id,
			moduleId: selectedModule.moduleId,
			exerciseId: selectedExercise.exerciseId,
			difficulty: selectedExercise.difficultyScore,
		},
		"Daily assignment created"
	);

	return created;
}

/**
 * Get today's assignment for a user.
 */
export async function getTodaysAssignment(
	userId: string
): Promise<typeof dailyAssignment.$inferSelect | null> {
	const today = getTodayDate();

	const [assignment] = await db
		.select()
		.from(dailyAssignment)
		.where(
			and(
				eq(dailyAssignment.userId, userId),
				eq(dailyAssignment.assignedDate, today),
				eq(dailyAssignment.assignmentType, "daily_featured")
			)
		)
		.limit(1);

	return assignment ?? null;
}

/**
 * Mark assignment as completed.
 */
export async function completeAssignment(assignmentId: string, score: number): Promise<void> {
	const [existing] = await db
		.select()
		.from(dailyAssignment)
		.where(eq(dailyAssignment.id, assignmentId))
		.limit(1);

	if (!existing) return;

	const newBestScore = existing.bestScore === null ? score : Math.max(existing.bestScore, score);

	await db
		.update(dailyAssignment)
		.set({
			status: "completed",
			completedAt: new Date(),
			bestScore: newBestScore,
			totalAttempts: (existing.totalAttempts ?? 0) + 1,
		})
		.where(eq(dailyAssignment.id, assignmentId));
}

/**
 * Expire old pending assignments.
 */
export async function expireOldAssignments(): Promise<number> {
	const now = new Date();

	const result = await db
		.update(dailyAssignment)
		.set({ status: "expired" })
		.where(and(eq(dailyAssignment.status, "pending"), sql`${dailyAssignment.expiresAt} < ${now}`))
		.returning({ id: dailyAssignment.id });

	return result.length;
}
