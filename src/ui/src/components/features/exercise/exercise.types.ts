/**
 * Exercise feature types
 * Types for exercise rendering, session management, and review
 */

// ============================================================================
// Exercise Types (matching database schema)
// ============================================================================

/**
 * Exercise type enum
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
 * Exercise difficulty levels
 */
export type ExerciseDifficulty = "easy" | "medium" | "hard";

/**
 * Step definition for multi-step exercises (causal_analysis, guided_analysis)
 */
export interface ExerciseStep {
	readonly stepNumber: number;
	readonly title: string;
	readonly prompt: string;
	readonly inputType: "open_ended" | "chips" | "multiple_choice";
	readonly chips?: readonly string[];
	readonly minWords?: number;
	readonly maxWords?: number;
	readonly aiGenerated?: boolean;
	readonly aiPromptTemplate?: string;
}

/**
 * Content structure for different exercise types
 */
export interface ExerciseContent {
	// Multiple choice
	readonly question?: string;
	readonly options?: readonly ExerciseOption[];

	// Scenarios
	readonly scenario?: string;
	readonly context?: string;

	// Open-ended / Reflection
	readonly prompt?: string;
	readonly minWords?: number;
	readonly maxWords?: number;

	// Ranking
	readonly items?: readonly RankingItem[];

	// Matching
	readonly pairs?: readonly MatchingPair[];

	// Timed decision
	readonly timeLimitSeconds?: number;

	// Multi-step exercises (causal_analysis, guided_analysis)
	readonly steps?: readonly ExerciseStep[];

	// Common
	readonly hints?: readonly string[];
	readonly explanation?: string;
	readonly resources?: readonly ExerciseResource[];
}

export interface ExerciseOption {
	readonly id: string;
	readonly text: string;
	readonly isCorrect?: boolean;
	readonly partialCredit?: number;
}

export interface RankingItem {
	readonly id: string;
	readonly text: string;
	readonly correctOrder?: number;
}

export interface MatchingPair {
	readonly left: string;
	readonly right: string;
}

export interface ExerciseResource {
	readonly title: string;
	readonly url: string;
}

/**
 * Glossary term for exercise sidebar
 */
export interface GlossaryTerm {
	readonly term: string;
	readonly definition: string;
}

/**
 * Exercise data from API
 */
export interface Exercise {
	readonly id: string;
	readonly title: string;
	readonly description?: string | null;
	readonly instructions: string;
	readonly instructionsShort?: string | null;
	readonly exerciseType: ExerciseType;
	readonly content: ExerciseContent;
	readonly level: number;
	readonly difficulty: ExerciseDifficulty;
	readonly difficultyScore: number;
	readonly estimatedDurationSeconds: number;
	readonly points: number;
	readonly hasExtendedMode: boolean;
	readonly moduleId: string;
	readonly tags?: readonly string[] | null;
	readonly biasTypes?: readonly string[] | null;
	readonly sidebarTips?: readonly string[] | null;
	readonly glossaryTerms?: readonly GlossaryTerm[] | null;
}

// ============================================================================
// Session Types
// ============================================================================

/**
 * Session status enum
 */
export type SessionStatus = "in_progress" | "reviewing" | "completed" | "abandoned";

/**
 * Session entry point enum
 */
export type SessionEntryPoint =
	| "daily_assignment"
	| "module_practice"
	| "recommended"
	| "continue_learning";

/**
 * Exercise session from API
 */
export interface ExerciseSession {
	readonly id: string;
	readonly userId: string;
	readonly moduleId?: string | null;
	readonly entryPoint: SessionEntryPoint;
	readonly status: SessionStatus;
	readonly exerciseCount: number;
	readonly completedCount: number;
	readonly currentIndex: number;
	readonly exerciseIds: readonly string[];
	readonly startedAt: string;
	readonly completedAt?: string | null;
	readonly lastActivityAt: string;
	readonly totalDurationSeconds?: number | null;
	readonly totalPausedSeconds: number;
	readonly totalScore?: number | null;
	readonly totalPointsEarned?: number | null;
	readonly totalMaxPoints?: number | null;
	readonly hintsUsedTotal: number;
	readonly dailyAssignmentId?: string | null;
	readonly module?: SessionModule | null;
}

export interface SessionModule {
	readonly id: string;
	readonly name?: string | null;
	readonly slug?: string | null;
}

// ============================================================================
// Attempt Types
// ============================================================================

/**
 * Attempt status enum
 */
export type AttemptStatus = "in_progress" | "completed" | "skipped" | "abandoned";

/**
 * Step response for multi-step exercises
 */
export interface StepResponse {
	readonly stepNumber: number;
	readonly text?: string;
	readonly selectedChips?: readonly string[];
	readonly selectedOptionId?: string;
	readonly aiGeneratedPrompt?: string;
	readonly completedAt?: string;
}

/**
 * User response structure for different exercise types
 */
export interface AttemptResponse {
	// Multiple choice
	readonly selectedOptionId?: string;
	readonly selectedOptionIds?: readonly string[];

	// Open-ended / Reflection
	readonly text?: string;

	// Ranking
	readonly orderedItemIds?: readonly string[];

	// Matching
	readonly matches?: readonly AttemptMatch[];

	// Timed decision
	readonly decisionMadeAt?: number; // ms from start

	// Multi-step exercises (causal_analysis, guided_analysis)
	readonly stepResponses?: readonly StepResponse[];
	readonly currentStepIndex?: number;

	// Meta
	readonly skipped?: boolean;
	readonly hintsUsed?: number;
	readonly usedExtendedMode?: boolean;

	// Dynamic completion flag (for exercises like causal_analysis where completion is determined at runtime)
	readonly isComplete?: boolean;
}

export interface AttemptMatch {
	readonly leftId: string;
	readonly rightId: string;
}

/**
 * AI feedback for open-ended exercises
 */
export interface AIFeedback {
	readonly overallScore?: number;
	readonly strengths?: readonly string[];
	readonly improvements?: readonly string[];
	readonly detailedFeedback?: string;
	readonly rubricScores?: readonly RubricScore[];
}

export interface RubricScore {
	readonly criterion: string;
	readonly score: number;
	readonly feedback: string;
}

/**
 * Exercise attempt from API
 */
export interface ExerciseAttempt {
	readonly id: string;
	readonly exerciseId: string;
	readonly status: AttemptStatus;
	readonly score?: number | null;
	readonly pointsEarned?: number | null;
	readonly response?: AttemptResponse | null;
	readonly aiFeedback?: AIFeedback | null;
	readonly durationSeconds?: number | null;
	readonly completedAt?: string | null;
}

// ============================================================================
// Renderer Types
// ============================================================================

/**
 * Props passed to all exercise renderers
 */
export interface ExerciseRendererProps {
	readonly exercise: Exercise;
	readonly response: AttemptResponse;
	readonly onResponseChange: (response: AttemptResponse) => void;
	readonly disabled?: boolean;
	readonly showFeedback?: boolean;
}

/**
 * Registry type for exercise renderers
 */
export type ExerciseRendererRegistry = {
	readonly [K in ExerciseType]: React.ComponentType<ExerciseRendererProps>;
};

// ============================================================================
// Session Provider Types
// ============================================================================

/**
 * Exercise with attempt data for session
 */
export interface SessionExercise extends Exercise {
	readonly attempt?: ExerciseAttempt | null;
}

/**
 * Session state managed by provider
 */
export interface SessionState {
	readonly session: ExerciseSession | null;
	readonly exercises: readonly SessionExercise[];
	readonly currentIndex: number;
	readonly responses: ReadonlyMap<string, AttemptResponse>;
	readonly hintsUsed: ReadonlyMap<string, number>;
	readonly isLoading: boolean;
	readonly isSubmitting: boolean;
	readonly error: string | null;
}

/**
 * Session context actions
 */
export interface SessionActions {
	readonly submitAnswer: (exerciseId: string, response: AttemptResponse) => Promise<void>;
	readonly skipExercise: (exerciseId: string) => Promise<void>;
	readonly useHint: (exerciseId: string) => void;
	readonly goToNext: () => void;
	readonly goToReview: () => void;
	readonly completeSession: () => Promise<void>;
	readonly abandonSession: () => Promise<void>;
	readonly resumeSession: () => void;
	readonly pauseTimer: () => void;
	readonly resumeTimer: () => void;
}

/**
 * Session context value
 */
export interface SessionContextValue extends SessionState, SessionActions {
	// Computed values
	readonly currentExercise: SessionExercise | null;
	readonly progress: SessionProgress;
	readonly isLastExercise: boolean;
	readonly canGoNext: boolean;
}

/**
 * Session progress for display
 */
export interface SessionProgress {
	readonly current: number;
	readonly total: number;
	readonly completed: number;
	readonly percentage: number;
}

// ============================================================================
// API Request/Response Types
// ============================================================================

/**
 * Create session request
 */
export interface CreateSessionRequest {
	readonly exerciseIds: readonly string[];
	readonly entryPoint: SessionEntryPoint;
	readonly moduleId?: string;
	readonly dailyAssignmentId?: string;
}

/**
 * Update session request
 */
export interface UpdateSessionRequest {
	readonly currentIndex?: number;
	readonly completedCount?: number;
	readonly status?: "reviewing" | "completed" | "abandoned";
	readonly totalPausedSeconds?: number;
	readonly totalScore?: number;
	readonly totalPointsEarned?: number;
	readonly totalMaxPoints?: number;
	readonly hintsUsedTotal?: number;
}

/**
 * Session API response
 */
export interface SessionResponse {
	readonly success: boolean;
	readonly session: ExerciseSession;
	readonly resumed?: boolean;
}

/**
 * Full session with exercises response
 */
export interface FullSessionResponse {
	readonly session: ExerciseSession;
	readonly exercises: readonly SessionExercise[];
}
