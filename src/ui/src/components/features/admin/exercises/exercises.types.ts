/**
 * Exercise admin types
 */

import type { User } from "../users/users.types";

/** Exercise type enum */
export type ExerciseType =
	| "multiple_choice"
	| "matching"
	| "ranking"
	| "timed_decision"
	| "open_ended"
	| "causal_analysis"
	| "guided_analysis"
	| "scenario";

/** Difficulty level */
export type Difficulty = "easy" | "medium" | "hard";

/** Scoring type */
export type ScoringType = "binary" | "partial" | "rubric" | "ai" | "ai_evaluated";

/** Glossary term with definition */
export interface GlossaryTerm {
	readonly term: string;
	readonly definition: string;
}

/**
 * Exercise as returned by admin API
 */
export interface Exercise {
	readonly id: string;
	readonly moduleId: string;
	readonly title: string;
	readonly slug: string;
	readonly description: string | null;
	readonly instructions: string | null;
	readonly instructionsShort: string | null;
	readonly exerciseType: ExerciseType;
	readonly content: unknown;
	readonly level: number;
	readonly difficulty: Difficulty;
	readonly difficultyScore: number;
	readonly estimatedDurationSeconds: number | null;
	readonly points: number;
	readonly scoringType: ScoringType;
	readonly scoringRubric: unknown | null;
	readonly aiEvaluationEnabled: boolean;
	readonly aiEvaluationPrompt: string | null;
	readonly aiTemplateId: string | null;
	readonly tags: string[] | null;
	readonly biasTypes: string[] | null;
	readonly sidebarTips: string[] | null;
	readonly glossaryTerms: GlossaryTerm[] | null;
	readonly hasExtendedMode: boolean;
	readonly extendedContent: unknown | null;
	readonly isIntegrationExercise: boolean;
	readonly requiredModules: string[] | null;
	readonly completionCount: number;
	readonly averageScore: number | null;
	readonly active: boolean;
	readonly publishedAt: string | null;
	readonly createdAt: string;
	readonly updatedAt: string;
	// Joined module info
	readonly moduleName: string;
	readonly moduleSlug: string;
}

/**
 * Exercise stats from the stats endpoint
 */
export interface ExerciseStats {
	readonly exerciseId: string;
	readonly title: string;
	readonly overview: {
		readonly totalAttempts: number;
		readonly completedCount: number;
		readonly completionRate: number;
		readonly averageScore: number | null;
		readonly averageDurationSeconds: number | null;
	};
	readonly scoreDistribution: ReadonlyArray<{
		readonly range: string;
		readonly count: number;
	}>;
	readonly feedback: {
		readonly totalFeedback: number;
		readonly averageRating: number | null;
	};
	readonly recentAttempts: ReadonlyArray<{
		readonly id: string;
		readonly userId: string;
		readonly score: number | null;
		readonly durationSeconds: number | null;
		readonly completedAt: string | null;
		readonly createdAt: string;
	}>;
}

/**
 * API response types
 */
export interface ExercisesListResponse {
	readonly success: boolean;
	readonly exercises: readonly Exercise[];
	readonly pagination: {
		readonly page: number;
		readonly limit: number;
		readonly total: number;
		readonly totalPages: number;
	};
}

export interface ExerciseDetailResponse {
	readonly success: boolean;
	readonly data: Exercise;
}

export interface ExerciseStatsResponse {
	readonly success: boolean;
	readonly data: ExerciseStats;
}

export interface BatchExercisesResponse {
	readonly success: boolean;
	readonly message: string;
	readonly affectedCount: number;
}

/**
 * Create/Update exercise data
 */
export interface CreateExerciseData {
	readonly moduleId: string;
	readonly title: string;
	readonly slug: string;
	readonly description?: string;
	readonly instructions?: string;
	readonly instructionsShort?: string;
	readonly exerciseType: ExerciseType;
	readonly content: unknown;
	readonly level: number;
	readonly difficultyScore: number;
	readonly difficulty: Difficulty;
	readonly estimatedDurationSeconds?: number;
	readonly points: number;
	readonly scoringType: ScoringType;
	readonly scoringRubric?: unknown;
	readonly aiEvaluationEnabled?: boolean;
	readonly aiEvaluationPrompt?: string;
	readonly aiTemplateId?: string;
	readonly tags?: string[];
	readonly biasTypes?: string[];
	readonly sidebarTips?: string[];
	readonly glossaryTerms?: string[];
	readonly hasExtendedMode?: boolean;
	readonly extendedContent?: unknown;
	readonly isIntegrationExercise?: boolean;
	readonly requiredModules?: string[];
}

export type UpdateExerciseData = Partial<CreateExerciseData>;

/**
 * Batch operations
 */
export type BatchOperation = "delete" | "activate" | "deactivate" | "move";

export interface BatchExercisesData {
	readonly exerciseIds: readonly string[];
	readonly operation: BatchOperation;
	readonly targetModuleId?: string;
}

/**
 * Filters
 */
export interface ExerciseFilters {
	readonly moduleId?: string;
	readonly type?: ExerciseType;
	readonly difficulty?: Difficulty;
	readonly includeInactive?: boolean;
	readonly search?: string;
}

/**
 * Component props
 */
export interface ExercisesContentProps {
	readonly user: User;
}

export interface ExerciseDetailProps {
	readonly exerciseId: string;
}
