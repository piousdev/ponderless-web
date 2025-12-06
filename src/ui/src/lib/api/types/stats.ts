/**
 * Score trend direction
 */
export type ScoreTrend = "improving" | "stable" | "declining";

/**
 * Exercise statistics from stats overview
 */
export type ExerciseStats = Readonly<{
	totalCompleted: number;
	totalSkipped: number;
	totalAttempts: number;
	uniqueExercises: number;
	averageScore: number;
	totalPointsEarned: number;
}>;

/**
 * Time statistics
 */
export type TimeStats = Readonly<{
	totalSeconds: number;
	totalMinutes: number;
	totalHours: number;
	averagePerExercise: number;
}>;

/**
 * Module completion statistics
 */
export type ModuleCompletionStats = Readonly<{
	started: number;
	completed: number;
	inProgress: number;
}>;

/**
 * Streak statistics (summary)
 */
export type StreakStats = Readonly<{
	current: number;
	longest: number;
	totalDays: number;
	lastCompletedDate: string | null;
}>;

/**
 * Learning journey statistics
 */
export type JourneyStats = Readonly<{
	daysSinceStart: number;
	firstActivityDate: string | null;
	lastActivityDate: string | null;
}>;

/**
 * Full stats overview from GET /api/stats/overview
 */
export type StatsOverview = Readonly<{
	exercises: ExerciseStats;
	time: TimeStats;
	modules: ModuleCompletionStats;
	streak: StreakStats;
	journey: JourneyStats;
}>;

/**
 * Response from GET /api/stats/overview
 */
export type StatsOverviewResponse = Readonly<{
	success: true;
	overview: StatsOverview;
}>;

/**
 * Daily data point in weekly stats
 */
export type DailyStatPoint = Readonly<{
	date: string;
	dayOfWeek: number;
	dayName: string;
	exercisesCompleted: number;
	exercisesSkipped: number;
	totalScore: number;
	averageScore: number;
	totalTimeSeconds: number;
}>;

/**
 * Week metadata
 */
export type WeekInfo = Readonly<{
	startDate: string;
	endDate: string;
	weekOffset: number;
}>;

/**
 * Weekly summary statistics
 */
export type WeeklySummary = Readonly<{
	totalExercisesCompleted: number;
	totalTimeSeconds: number;
	totalTimeMinutes: number;
	activeDays: number;
	averageExercisesPerActiveDay: number;
	averageScore: number;
	completionRate: number;
}>;

/**
 * Response from GET /api/stats/weekly
 */
export type WeeklyStatsResponse = Readonly<{
	success: true;
	week: WeekInfo;
	days: readonly DailyStatPoint[];
	summary: WeeklySummary;
}>;

/**
 * Monthly trend comparison
 */
export type MonthlyTrend = Readonly<{
	exercisesChange: number;
	timeChange: number;
	scoreChange: number;
	streakChange: number;
}>;

/**
 * Response from GET /api/stats/monthly
 */
export type MonthlyStatsResponse = Readonly<{
	success: true;
	month: {
		year: number;
		month: number;
		startDate: string;
		endDate: string;
	};
	currentMonth: {
		totalExercises: number;
		totalTimeMinutes: number;
		averageScore: number;
		activeDays: number;
	};
	previousMonth: {
		totalExercises: number;
		totalTimeMinutes: number;
		averageScore: number;
		activeDays: number;
	};
	trend: MonthlyTrend;
}>;
