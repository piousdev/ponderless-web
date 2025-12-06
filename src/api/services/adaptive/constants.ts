/**
 * Adaptive Learning System Constants
 *
 * Configurable thresholds, half-lives, and parameters for the adaptive algorithm.
 * Based on research: Forward Decay, Spaced Repetition (FSRS/SM-4), and Educational EWS.
 */

/**
 * Half-life values for exponential decay weighting (in days).
 * Different modules can decay at different rates based on skill type.
 * Formula: weight = e^(-ln(2) / halfLife * daysAgo)
 */
export const HALF_LIFE_DAYS = {
	default: 14, // 2 weeks - general skills
	cognitive: 21, // 3 weeks - cognitive skills persist longer
	behavioral: 10, // behavioral patterns need more frequent reinforcement
} as const;

/**
 * Minimum data requirements before adaptive algorithm activates.
 */
export const MINIMUM_DATA = {
	exercisesForAdaptation: 5, // Need at least 5 exercises before adapting
	daysForTrend: 7, // Need at least 7 days of data for trend analysis
	exercisesForRecommendation: 3, // Need at least 3 for difficulty recommendation
} as const;

/**
 * Performance thresholds for status flags.
 */
export const PERFORMANCE_THRESHOLDS = {
	// Score thresholds (0-100)
	lowPerformance: 40, // Below this = needs support
	excellingThreshold: 85, // Above this = excelling
	passingThreshold: 60, // Considered "passing"

	// Trend thresholds
	improvingSlope: 0.5, // Slope > 0.5 = improving
	decliningSlope: -0.5, // Slope < -0.5 = declining
	plateauSlopeRange: 0.3, // |slope| < 0.3 = plateau

	// Variance thresholds
	highVariance: 25, // Std dev > 25 = erratic performance
	lowVariance: 10, // Std dev < 10 = consistent
} as const;

/**
 * Intervention detection thresholds.
 */
export const INTERVENTION_THRESHOLDS = {
	// Low performance trigger
	lowPerformanceCount: 5, // 5+ exercises below threshold
	lowPerformanceScore: 40, // Score threshold

	// Plateau detection
	plateauDays: 14, // No improvement for 14+ days

	// Rapid decline detection
	declinePoints: 15, // Drop of 15+ points
	declineDays: 7, // Within 7 days

	// Erratic performance
	erraticVariance: 25, // Std deviation threshold

	// Long absence
	absenceDays: 7, // No activity for 7+ days
} as const;

/**
 * Intervention severity levels.
 */
export const INTERVENTION_SEVERITY = {
	low: "low",
	medium: "medium",
	high: "high",
} as const;

/**
 * Difficulty adjustment parameters.
 */
export const DIFFICULTY_PARAMS = {
	minDifficulty: 1,
	maxDifficulty: 100,
	adjustmentStep: 5, // How much to adjust per adaptation
	velocityMultiplier: 2, // How much velocity affects adjustment
} as const;

/**
 * Cross-module boost configuration.
 * Some modules can boost performance in related modules.
 */
export const CROSS_MODULE_BOOST = {
	maxBoost: 10, // Maximum cross-module boost
	boostDecayDays: 30, // Boost decays over 30 days
} as const;

/**
 * Streak milestone configuration.
 */
export const STREAK_MILESTONES = {
	// Day counts that award freeze tokens
	milestones: [7, 14, 30, 60, 100, 365] as const,

	// Freeze tokens awarded per milestone
	tokensPerMilestone: {
		7: 1,
		14: 1,
		30: 2,
		60: 2,
		100: 3,
		365: 5,
	} as const,

	// Grace day configuration
	graceDaysMax: 1,
	graceDayResetDays: 7, // Grace day resets after 7 days of consistent activity
} as const;

/**
 * Spaced repetition intervals for exercise exclusion.
 * Based on FSRS algorithm optimal intervals.
 */
export const SPACED_REPETITION = {
	// Days to exclude recently completed exercises
	exclusionIntervals: {
		mastered: 30, // Score >= 90
		proficient: 14, // Score >= 70
		developing: 7, // Score >= 50
		struggling: 3, // Score < 50
	} as const,

	// Default exclusion window
	defaultExclusionDays: 7,
} as const;

/**
 * Daily assignment configuration.
 */
export const DAILY_ASSIGNMENT = {
	// Module selection weights
	weakModuleWeight: 2.0, // Weak areas weighted 2x
	normalModuleWeight: 1.0,

	// Variety rules
	excludeYesterdaysModule: true,
	maxConsecutiveSameModule: 2,
} as const;

/**
 * Batch job configuration.
 */
export const BATCH_JOB = {
	// Processing chunk size
	userChunkSize: 100, // Process 100 users at a time

	// Cron schedules (UTC)
	dailyBatchCron: "0 3 * * *", // 3 AM UTC
	streakUpdateCron: "0 0 * * *", // Midnight UTC

	// Job types
	jobTypes: {
		dailyAdaptation: "daily_adaptation",
		streakUpdate: "streak_update",
		summaryCompute: "summary_compute",
		assignmentGeneration: "assignment_generation",
	} as const,
} as const;

/**
 * Achievement criteria types.
 */
export const ACHIEVEMENT_CRITERIA = {
	// Completion-based
	exercisesCompleted: "exercises_completed",
	modulesCompleted: "modules_completed",
	perfectScores: "perfect_scores",

	// Streak-based
	streakDays: "streak_days",
	longestStreak: "longest_streak",

	// Score-based
	averageScore: "average_score",
	assessmentScore: "assessment_score",

	// Milestone-based
	levelReached: "level_reached",
	allModulesStarted: "all_modules_started",
} as const;

/**
 * Time windows for performance summary.
 */
export const TIME_WINDOWS = {
	last7Days: "last_7_days",
	last30Days: "last_30_days",
	allTime: "all_time",
} as const;

export type TimeWindow = (typeof TIME_WINDOWS)[keyof typeof TIME_WINDOWS];
export type InterventionSeverity =
	(typeof INTERVENTION_SEVERITY)[keyof typeof INTERVENTION_SEVERITY];
export type JobType = (typeof BATCH_JOB.jobTypes)[keyof typeof BATCH_JOB.jobTypes];
