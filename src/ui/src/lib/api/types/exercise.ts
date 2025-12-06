import type { Difficulty, ExerciseType } from "./daily";

/**
 * Scoring type for exercises
 */
export type ScoringType = "binary" | "partial" | "rubric" | "ai_evaluated";

/**
 * Module info within an exercise
 */
export type ExerciseModule = Readonly<{
	id: string;
	name: string;
	slug: string;
}>;

/**
 * Scoring rubric item
 */
export type ScoringRubricItem = Readonly<{
	criterion: string;
	weight: number;
	description?: string;
}>;

/**
 * User's attempt history for an exercise
 */
export type UserAttemptHistory = Readonly<{
	recentAttempts: readonly Readonly<{
		id: string;
		attemptNumber: number;
		score: number | null;
		pointsEarned: number | null;
		status: string;
		durationSeconds: number | null;
		completedAt: string | null;
	}>[];
	bestScore: number | null;
	totalAttempts: number;
}>;

/**
 * Exercise in list view (from GET /api/exercises)
 */
export type ExerciseListItem = Readonly<{
	id: string;
	title: string;
	slug: string;
	description: string | null;
	exerciseType: ExerciseType;
	level: number;
	difficultyScore: number;
	difficulty: Difficulty;
	estimatedDurationSeconds: number;
	points: number;
	tags: readonly string[] | null;
	hasExtendedMode: boolean;
	completionCount: number;
	averageScore: number | null;
	averageDurationSeconds: number | null;
	module: ExerciseModule;
}>;

/**
 * Full exercise detail (from GET /api/exercises/:id)
 */
export type Exercise = Readonly<{
	id: string;
	title: string;
	slug: string;
	description: string | null;
	instructions: string | null;
	instructionsShort: string | null;
	exerciseType: ExerciseType;
	content: unknown;
	level: number;
	difficultyScore: number;
	difficulty: Difficulty;
	estimatedDurationSeconds: number;
	points: number;
	scoringType: ScoringType;
	scoringRubric: readonly ScoringRubricItem[] | null;
	aiEvaluationEnabled: boolean;
	tags: readonly string[] | null;
	biasTypes: readonly string[] | null;
	hasExtendedMode: boolean;
	extendedContent: unknown | null;
	extendedContentLocked: boolean;
	isIntegrationExercise: boolean;
	requiredModules: readonly string[] | null;
	completionCount: number;
	averageScore: number | null;
	averageDurationSeconds: number | null;
	module: ExerciseModule;
}>;

/**
 * Response from GET /api/exercises (list)
 */
export type ListExercisesResponse = Readonly<{
	success: true;
	exercises: readonly ExerciseListItem[];
	pagination: Readonly<{
		page: number;
		limit: number;
		total: number;
		totalPages: number;
	}>;
}>;

/**
 * Response from GET /api/exercises/:id
 */
export type GetExerciseResponse = Readonly<{
	success: true;
	exercise: Exercise;
	userAttempts: UserAttemptHistory | null;
}>;

/**
 * Query parameters for listing exercises
 */
export type ListExercisesParams = Readonly<{
	page?: number;
	limit?: number;
	moduleId?: string;
	moduleSlug?: string;
	level?: number;
	difficulty?: Difficulty;
	type?: ExerciseType;
}>;
