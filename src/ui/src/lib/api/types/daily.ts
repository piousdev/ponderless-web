/**
 * Assignment status values
 */
export type AssignmentStatus = "pending" | "completed" | "skipped" | "expired";

/**
 * Assignment type values
 */
export type AssignmentType =
	| "daily_featured"
	| "practice"
	| "bonus"
	| "makeup"
	| "recommended"
	| "integration";

/**
 * Exercise difficulty levels
 */
export type Difficulty = "easy" | "medium" | "hard";

/**
 * Exercise type values
 */
export type ExerciseType =
	| "multiple_choice"
	| "open_ended"
	| "scenario"
	| "ranking"
	| "matching"
	| "reflection"
	| "timed_decision"
	| "guided_analysis"
	| "causal_analysis";

/**
 * Exercise data within an assignment
 */
export type AssignmentExercise = Readonly<{
	id: string;
	title: string;
	slug: string;
	description: string | null;
	exerciseType: ExerciseType;
	level: number;
	difficulty: Difficulty;
	points: number;
	estimatedDurationSeconds: number;
}>;

/**
 * Module data within an assignment
 */
export type AssignmentModule = Readonly<{
	id: string;
	name: string;
	slug: string;
	icon: string | null;
	color: string | null;
}>;

/**
 * A daily assignment
 */
export type DailyAssignment = Readonly<{
	id: string;
	assignedDate: string;
	assignmentType: AssignmentType;
	status: AssignmentStatus;
	completedAt: string | null;
	bestScore: number | null;
	totalAttempts: number | null;
	expiresAt: string | null;
	exercise: AssignmentExercise;
	module: AssignmentModule;
}>;

/**
 * Response from GET /api/daily
 */
export type DailyResponse = Readonly<{
	success: true;
	date: string;
	assignments: readonly DailyAssignment[];
	generated?: boolean;
	message?: string;
}>;
