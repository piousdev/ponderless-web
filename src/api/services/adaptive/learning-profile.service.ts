/**
 * Learning Profile Service
 *
 * Aggregates data from multiple sources to build a comprehensive
 * learning profile with positive framing for user-facing display.
 *
 * Uses aggregator pattern to fetch data in parallel and supports
 * field selection via expand parameter.
 */

import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "../../db";
import {
	achievement,
	adaptiveProfile,
	exerciseAttempt,
	module,
	moduleProgress,
	streak,
	userAchievement,
} from "../../db/schema";
import { logger } from "../../lib/logger";
import type {
	ConfidenceLevel,
	LearningPace,
	LearningProfileExpand,
	Milestone,
	ModuleMetric,
} from "../../lib/validations/adaptive";
import { MINIMUM_DATA, PERFORMANCE_THRESHOLDS } from "./constants";
import { calculateAverageRetrievability, getFsrsStateStats } from "./fsrs.service";

// ============================================================================
// Types
// ============================================================================

interface LearningProfileBase {
	overallProgress: number;
	learningPace: LearningPace;
	strengths: ModuleMetric[];
	growthAreas: ModuleMetric[];
	currentFocusModules: Array<{
		moduleId: string;
		moduleSlug: string;
		moduleName: string;
		progress: number;
	}>;
	summary: string;
}

interface LearningProfileMilestones {
	upcomingMilestones: Milestone[];
}

interface LearningProfilePersonalization {
	personalizationSummary: string;
	preferredDifficulty: number | null;
	averageSessionLength: number | null;
	bestTimeOfDay: string | null;
	learningStyle: string | null;
}

interface LearningProfileFsrsStats {
	memoryRetention: number | null;
	exercisesDueForReview: number;
	exercisesByState: {
		new: number;
		learning: number;
		review: number;
		relearning: number;
	};
}

interface LearningProfileRecentActivity {
	lastActivityDate: Date | null;
	currentStreak: number;
	exercisesThisWeek: number;
	averageScoreThisWeek: number | null;
}

export interface LearningProfile extends LearningProfileBase {
	milestones?: LearningProfileMilestones;
	personalization?: LearningProfilePersonalization;
	fsrsStats?: LearningProfileFsrsStats;
	recentActivity?: LearningProfileRecentActivity;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Determine confidence level based on exercise count.
 */
function getConfidenceLevel(exerciseCount: number): ConfidenceLevel {
	if (exerciseCount >= 20) return "high";
	if (exerciseCount >= MINIMUM_DATA.exercisesForAdaptation) return "medium";
	return "low";
}

/**
 * Determine learning pace based on performance velocity and consistency.
 * Uses positive framing - no negative labels.
 */
function determineLearningPace(
	velocity: number | null,
	_consistency: number | null,
	avgScore: number | null
): LearningPace {
	// Fast learners: high velocity or consistently high scores
	if (
		(velocity !== null && velocity > 0.5) ||
		(avgScore !== null && avgScore >= PERFORMANCE_THRESHOLDS.excellingThreshold)
	) {
		return "accelerated";
	}

	// Building foundation: lower scores but still progressing
	if (avgScore !== null && avgScore < PERFORMANCE_THRESHOLDS.passingThreshold) {
		return "building_foundation";
	}

	// Default: steady pace
	return "steady";
}

/**
 * Determine trend from velocity (positive framing).
 */
function velocityToTrend(velocity: number | null): "improving" | "stable" | "needs_attention" {
	if (velocity === null) return "stable";
	if (velocity > PERFORMANCE_THRESHOLDS.improvingSlope) return "improving";
	if (velocity < PERFORMANCE_THRESHOLDS.decliningSlope) return "needs_attention";
	return "stable";
}

/**
 * Generate a human-readable summary with positive framing.
 */
function generateSummary(
	pace: LearningPace,
	strengths: ModuleMetric[],
	growthAreas: ModuleMetric[],
	overallProgress: number
): string {
	const paceText = {
		accelerated: "You're making excellent progress",
		steady: "You're progressing well",
		building_foundation: "You're building a strong foundation",
	}[pace];

	const strengthText =
		strengths.length > 0 && strengths[0]
			? ` with particular strength in ${strengths[0].moduleName}`
			: "";

	const focusText =
		growthAreas.length > 0 && growthAreas[0]
			? `. Consider focusing on ${growthAreas[0].moduleName} to round out your skills`
			: "";

	const progressText =
		overallProgress > 0 ? ` You've completed ${Math.round(overallProgress)}% overall.` : "";

	return `${paceText}${strengthText}${focusText}.${progressText}`;
}

/**
 * Generate personalization summary with encouraging language.
 */
function generatePersonalizationSummary(
	preferredDifficulty: number | null,
	avgSessionLength: number | null,
	bestTime: string | null
): string {
	const parts: string[] = [];

	if (preferredDifficulty !== null) {
		if (preferredDifficulty >= 70) {
			parts.push("You thrive on challenging exercises");
		} else if (preferredDifficulty <= 30) {
			parts.push("You prefer to build confidence with foundational exercises");
		} else {
			parts.push("You work best with moderately challenging exercises");
		}
	}

	if (avgSessionLength !== null) {
		if (avgSessionLength >= 15) {
			parts.push("enjoy longer focused sessions");
		} else if (avgSessionLength <= 5) {
			parts.push("prefer quick, focused practice");
		} else {
			parts.push("balance your practice well");
		}
	}

	if (bestTime) {
		parts.push(`and are most active in the ${bestTime}`);
	}

	return parts.length > 0
		? `${parts.join(", ")}.`
		: "We're learning your preferences as you practice.";
}

// ============================================================================
// Data Fetching Functions (run in parallel)
// ============================================================================

/**
 * Fetch base profile data.
 */
async function fetchBaseProfileData(userId: string): Promise<{
	profiles: Array<typeof adaptiveProfile.$inferSelect>;
	modules: Array<typeof module.$inferSelect>;
	progress: Array<typeof moduleProgress.$inferSelect>;
}> {
	const [profiles, modules, progress] = await Promise.all([
		db.select().from(adaptiveProfile).where(eq(adaptiveProfile.userId, userId)),
		db.select().from(module).where(eq(module.active, true)).orderBy(module.displayOrder),
		db.select().from(moduleProgress).where(eq(moduleProgress.userId, userId)),
	]);

	return { profiles, modules, progress };
}

/**
 * Fetch milestone-related data.
 */
async function fetchMilestoneData(userId: string): Promise<{
	userStreak: typeof streak.$inferSelect | null;
	earnedAchievements: number;
	totalAchievements: number;
	nextLevelProgress: Array<{ moduleId: string; level: number; progress: number }>;
}> {
	const [userStreakResult, earnedResult, totalResult, progressResult] = await Promise.all([
		db.select().from(streak).where(eq(streak.userId, userId)).limit(1),
		db
			.select({ count: count() })
			.from(userAchievement)
			.where(and(eq(userAchievement.userId, userId), sql`${userAchievement.earnedAt} IS NOT NULL`)),
		db.select({ count: count() }).from(achievement).where(eq(achievement.active, true)),
		db
			.select({
				moduleId: moduleProgress.moduleId,
				level: moduleProgress.currentLevel,
				progress: moduleProgress.levelProgress,
			})
			.from(moduleProgress)
			.where(eq(moduleProgress.userId, userId)),
	]);

	return {
		userStreak: userStreakResult[0] ?? null,
		earnedAchievements: earnedResult[0]?.count ?? 0,
		totalAchievements: totalResult[0]?.count ?? 0,
		nextLevelProgress: progressResult.map((p) => ({
			moduleId: p.moduleId,
			level: p.level,
			progress: Number(p.progress) || 0,
		})),
	};
}

/**
 * Fetch recent activity data.
 */
async function fetchRecentActivityData(userId: string): Promise<{
	lastActivity: Date | null;
	currentStreak: number;
	weeklyExercises: number;
	weeklyAvgScore: number | null;
}> {
	const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

	const [lastActivityResult, streakResult, weeklyStatsResult] = await Promise.all([
		db
			.select({ completedAt: exerciseAttempt.completedAt })
			.from(exerciseAttempt)
			.where(and(eq(exerciseAttempt.userId, userId), eq(exerciseAttempt.status, "completed")))
			.orderBy(desc(exerciseAttempt.completedAt))
			.limit(1),
		db
			.select({ currentStreak: streak.currentStreak })
			.from(streak)
			.where(eq(streak.userId, userId))
			.limit(1),
		db
			.select({
				count: count(),
				avgScore: sql<number>`avg(${exerciseAttempt.score})`,
			})
			.from(exerciseAttempt)
			.where(
				and(
					eq(exerciseAttempt.userId, userId),
					eq(exerciseAttempt.status, "completed"),
					gte(exerciseAttempt.completedAt, weekAgo)
				)
			),
	]);

	return {
		lastActivity: lastActivityResult[0]?.completedAt ?? null,
		currentStreak: streakResult[0]?.currentStreak ?? 0,
		weeklyExercises: weeklyStatsResult[0]?.count ?? 0,
		weeklyAvgScore: weeklyStatsResult[0]?.avgScore ?? null,
	};
}

/**
 * Fetch personalization data from exercise patterns.
 */
async function fetchPersonalizationData(userId: string): Promise<{
	preferredDifficulty: number | null;
	avgSessionMinutes: number | null;
	bestTimeOfDay: string | null;
}> {
	// Get average session length and preferred difficulty
	const [difficultyResult, sessionResult, timeResult] = await Promise.all([
		// Preferred difficulty (where they score best)
		db
			.select({
				avgDifficulty: sql<number>`avg(${exerciseAttempt.exerciseDifficultyScore})`,
			})
			.from(exerciseAttempt)
			.where(
				and(
					eq(exerciseAttempt.userId, userId),
					eq(exerciseAttempt.status, "completed"),
					gte(exerciseAttempt.score, 70)
				)
			),
		// Average session duration
		db
			.select({
				avgDuration: sql<number>`avg(${exerciseAttempt.durationSeconds})`,
			})
			.from(exerciseAttempt)
			.where(and(eq(exerciseAttempt.userId, userId), eq(exerciseAttempt.status, "completed"))),
		// Best time of day (most common hour)
		db
			.select({
				hour: sql<number>`extract(hour from ${exerciseAttempt.completedAt})`,
				count: count(),
			})
			.from(exerciseAttempt)
			.where(and(eq(exerciseAttempt.userId, userId), eq(exerciseAttempt.status, "completed")))
			.groupBy(sql`extract(hour from ${exerciseAttempt.completedAt})`)
			.orderBy(desc(count()))
			.limit(1),
	]);

	// Determine time of day label
	let bestTimeOfDay: string | null = null;
	if (timeResult[0]?.hour !== undefined) {
		const hour = Number(timeResult[0].hour);
		if (hour >= 5 && hour < 12) bestTimeOfDay = "morning";
		else if (hour >= 12 && hour < 17) bestTimeOfDay = "afternoon";
		else if (hour >= 17 && hour < 21) bestTimeOfDay = "evening";
		else bestTimeOfDay = "night";
	}

	return {
		preferredDifficulty: difficultyResult[0]?.avgDifficulty ?? null,
		avgSessionMinutes: sessionResult[0]?.avgDuration
			? Math.round(Number(sessionResult[0].avgDuration) / 60)
			: null,
		bestTimeOfDay,
	};
}

// ============================================================================
// Main Service Functions
// ============================================================================

/**
 * Get learning profile for a user with optional expanded sections.
 */
export async function getLearningProfile(
	userId: string,
	expand: LearningProfileExpand[] = []
): Promise<LearningProfile> {
	logger.debug({ userId, expand }, "Fetching learning profile");

	// Fetch base data (always needed)
	const baseData = await fetchBaseProfileData(userId);
	const { profiles, modules, progress } = baseData;

	// Build module metrics with confidence scores
	const moduleMetrics: ModuleMetric[] = [];
	const moduleMap = new Map(modules.map((m) => [m.id, m]));

	for (const profile of profiles) {
		const mod = moduleMap.get(profile.moduleId);
		if (!mod) continue;

		const weightedScore = profile.weightedScore ? Number.parseFloat(profile.weightedScore) : null;
		const velocity = profile.performanceVelocity
			? Number.parseFloat(profile.performanceVelocity)
			: null;

		moduleMetrics.push({
			moduleId: profile.moduleId,
			moduleSlug: mod.slug,
			moduleName: mod.name,
			score: weightedScore ?? 0,
			confidence: getConfidenceLevel(profile.exerciseCount),
			exerciseCount: profile.exerciseCount,
			trend: velocityToTrend(velocity),
		});
	}

	// Sort by score to find strengths (top 2) and growth areas (bottom 2)
	const sortedMetrics = [...moduleMetrics].sort((a, b) => b.score - a.score);
	const strengths = sortedMetrics.slice(0, 2).filter((m) => m.exerciseCount >= 3);
	const growthAreas = sortedMetrics
		.slice(-2)
		.reverse()
		.filter((m) => m.score < PERFORMANCE_THRESHOLDS.excellingThreshold && m.exerciseCount >= 3);

	// Calculate overall progress
	const totalExercisesCompleted = progress.reduce((sum, p) => sum + p.exercisesCompleted, 0);
	const totalExercisesAvailable = progress.reduce((sum, p) => sum + p.exercisesAvailable, 0);
	const overallProgress =
		totalExercisesAvailable > 0 ? (totalExercisesCompleted / totalExercisesAvailable) * 100 : 0;

	// Determine learning pace
	const avgVelocity =
		profiles.length > 0
			? profiles.reduce(
					(sum, p) => sum + (p.performanceVelocity ? Number.parseFloat(p.performanceVelocity) : 0),
					0
				) / profiles.length
			: null;
	const avgScore =
		moduleMetrics.length > 0
			? moduleMetrics.reduce((sum, m) => sum + m.score, 0) / moduleMetrics.length
			: null;
	const learningPace = determineLearningPace(avgVelocity, null, avgScore);

	// Get current focus modules (in progress)
	const currentFocusModules = progress
		.filter((p) => p.status === "in_progress")
		.slice(0, 3)
		.map((p) => {
			const mod = moduleMap.get(p.moduleId);
			return {
				moduleId: p.moduleId,
				moduleSlug: mod?.slug ?? "",
				moduleName: mod?.name ?? "",
				progress: Number(p.levelProgress) || 0,
			};
		});

	// Build base profile
	const profile: LearningProfile = {
		overallProgress: Math.round(overallProgress * 100) / 100,
		learningPace,
		strengths,
		growthAreas,
		currentFocusModules,
		summary: generateSummary(learningPace, strengths, growthAreas, overallProgress),
	};

	// Fetch expanded sections in parallel
	const expandPromises: Promise<void>[] = [];

	if (expand.includes("milestones")) {
		expandPromises.push(
			fetchMilestoneData(userId).then((data) => {
				const milestones: Milestone[] = [];

				// Streak milestone
				if (data.userStreak) {
					const userStreak = data.userStreak;
					const nextStreakMilestone = [7, 14, 30, 60, 100, 365].find(
						(m) => m > userStreak.currentStreak
					);
					if (nextStreakMilestone) {
						milestones.push({
							type: "streak",
							name: `${nextStreakMilestone}-Day Streak`,
							description: `Reach a ${nextStreakMilestone}-day practice streak`,
							progress: Math.round((userStreak.currentStreak / nextStreakMilestone) * 100),
							target: nextStreakMilestone,
							current: userStreak.currentStreak,
							estimatedDays: nextStreakMilestone - userStreak.currentStreak,
						});
					}
				}

				// Achievement milestone
				if (data.totalAchievements > 0) {
					milestones.push({
						type: "achievement",
						name: "Badge Collector",
						description: "Earn all available badges",
						progress: Math.round((data.earnedAchievements / data.totalAchievements) * 100),
						target: data.totalAchievements,
						current: data.earnedAchievements,
					});
				}

				// Level milestones (next level for each module)
				for (const prog of data.nextLevelProgress.slice(0, 2)) {
					if (prog.level < 10) {
						const mod = moduleMap.get(prog.moduleId);
						milestones.push({
							type: "level",
							name: `${mod?.name ?? "Module"} Level ${prog.level + 1}`,
							description: `Reach level ${prog.level + 1}`,
							progress: prog.progress,
							target: prog.level + 1,
							current: prog.level,
						});
					}
				}

				profile.milestones = { upcomingMilestones: milestones.slice(0, 5) };
			})
		);
	}

	if (expand.includes("personalization")) {
		expandPromises.push(
			fetchPersonalizationData(userId).then((data) => {
				profile.personalization = {
					personalizationSummary: generatePersonalizationSummary(
						data.preferredDifficulty,
						data.avgSessionMinutes,
						data.bestTimeOfDay
					),
					preferredDifficulty: data.preferredDifficulty
						? Math.round(data.preferredDifficulty)
						: null,
					averageSessionLength: data.avgSessionMinutes,
					bestTimeOfDay: data.bestTimeOfDay,
					learningStyle: null, // Future enhancement
				};
			})
		);
	}

	if (expand.includes("fsrsStats")) {
		expandPromises.push(
			Promise.all([calculateAverageRetrievability(userId), getFsrsStateStats(userId)]).then(
				([retention, stats]) => {
					profile.fsrsStats = {
						memoryRetention: retention ? Math.round(retention * 100) : null,
						exercisesDueForReview: stats.dueNow,
						exercisesByState: {
							new: stats.new,
							learning: stats.learning,
							review: stats.review,
							relearning: stats.relearning,
						},
					};
				}
			)
		);
	}

	if (expand.includes("recentActivity")) {
		expandPromises.push(
			fetchRecentActivityData(userId).then((data) => {
				profile.recentActivity = {
					lastActivityDate: data.lastActivity,
					currentStreak: data.currentStreak,
					exercisesThisWeek: data.weeklyExercises,
					averageScoreThisWeek: data.weeklyAvgScore ? Math.round(data.weeklyAvgScore) : null,
				};
			})
		);
	}

	// Wait for all expanded sections
	await Promise.all(expandPromises);

	logger.debug({ userId, hasExpanded: expand.length > 0 }, "Learning profile fetched");

	return profile;
}
