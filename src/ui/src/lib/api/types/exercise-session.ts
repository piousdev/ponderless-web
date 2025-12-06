import type { Difficulty, ExerciseType } from "./daily";

/**
 * Session entry point - where the session was started from
 */
export type SessionEntryPoint =
	| "daily"
	| "module"
	| "recommended"
	| "integration"
	| "assessment"
	| "analysis";

/**
 * Session status values
 */
export type SessionStatus = "in_progress" | "reviewing" | "completed" | "abandoned";

/**
 * Completion status for exercise attempts
 */
export type CompletionStatus = "in_progress" | "completed" | "skipped";

/**
 * Module info within a session
 */
export type SessionModule = Readonly<{
	id: string;
	name: string | null;
	slug: string | null;
}>;

/**
 * Exercise attempt response data
 */
export type ExerciseAttemptResponse = Readonly<{
	// Multiple choice
	selectedOptionId?: string;
	selectedOptionIds?: readonly string[];
	// Open-ended
	text?: string;
	// Ranking
	orderedItemIds?: readonly string[];
	// Matching
	matches?: readonly Readonly<{ leftId: string; rightId: string }>[];
	// Timed decision
	decisionMadeAt?: number;
	// Meta
	skipped?: boolean;
	hintsUsed?: number;
	usedExtendedMode?: boolean;
}>;

/**
 * AI feedback for open-ended exercises
 */
export type AiFeedback = Readonly<{
	overallScore?: number;
	strengths?: readonly string[];
	improvements?: readonly string[];
	detailedFeedback?: string;
	rubricScores?: readonly Readonly<{
		criterion: string;
		score: number;
		feedback: string;
	}>[];
}>;

/**
 * Exercise attempt within a session
 */
export type SessionExerciseAttempt = Readonly<{
	id: string;
	exerciseId: string;
	status: CompletionStatus;
	score: number | null;
	pointsEarned: number | null;
	response: ExerciseAttemptResponse | null;
	aiFeedback: AiFeedback | null;
	durationSeconds: number | null;
	completedAt: string | null;
}>;

/**
 * Exercise within a session (includes attempt if exists)
 */
export type SessionExercise = Readonly<{
	id: string;
	exerciseType: ExerciseType;
	title: string;
	difficulty: Difficulty;
	level: number;
	points: number;
	content: unknown;
	attempt: SessionExerciseAttempt | null;
}>;

/**
 * Base session data (common fields)
 */
export type ExerciseSessionBase = Readonly<{
	id: string;
	moduleId: string | null;
	entryPoint: SessionEntryPoint;
	status: SessionStatus;
	exerciseCount: number;
	completedCount: number;
	currentIndex: number;
	exerciseIds: readonly string[];
	startedAt: string;
	module: SessionModule | null;
}>;

/**
 * Full session with all fields (from GET /:id)
 */
export type ExerciseSession = ExerciseSessionBase &
	Readonly<{
		completedAt: string | null;
		lastActivityAt: string;
		totalDurationSeconds: number | null;
		totalPausedSeconds: number;
		totalScore: number | null;
		totalPointsEarned: number | null;
		totalMaxPoints: number | null;
		hintsUsedTotal: number;
		dailyAssignmentId: string | null;
	}>;

/**
 * Active session (from GET /active)
 */
export type ActiveSession = ExerciseSessionBase &
	Readonly<{
		lastActivityAt: string;
	}>;

/**
 * Session in list view (from GET /)
 */
export type ExerciseSessionListItem = Readonly<{
	id: string;
	moduleId: string | null;
	entryPoint: SessionEntryPoint;
	status: SessionStatus;
	exerciseCount: number;
	completedCount: number;
	currentIndex: number;
	startedAt: string;
	completedAt: string | null;
	totalDurationSeconds: number | null;
	totalScore: number | null;
	totalPointsEarned: number | null;
	totalMaxPoints: number | null;
	hintsUsedTotal: number;
	module: SessionModule | null;
}>;

/**
 * Response from POST /api/exercise-sessions
 */
export type CreateExerciseSessionResponse = Readonly<{
	success: true;
	session: ExerciseSessionBase &
		Readonly<{
			totalMaxPoints: number | null;
		}>;
	resumed: boolean;
}>;

/**
 * Response from GET /api/exercise-sessions/:id
 */
export type GetExerciseSessionResponse = Readonly<{
	session: ExerciseSession;
	exercises: readonly SessionExercise[];
}>;

/**
 * Response from GET /api/exercise-sessions/active
 */
export type GetActiveSessionResponse = Readonly<{
	session: ActiveSession | null;
}>;

/**
 * Response from GET /api/exercise-sessions (list)
 */
export type ListExerciseSessionsResponse = Readonly<{
	sessions: readonly ExerciseSessionListItem[];
	pagination: Readonly<{
		page: number;
		limit: number;
		total: number;
		totalPages: number;
		hasMore: boolean;
	}>;
}>;

/**
 * Response from PATCH /api/exercise-sessions/:id
 */
export type UpdateExerciseSessionResponse = Readonly<{
	success: true;
	session: Readonly<{
		id: string;
		moduleId: string | null;
		entryPoint: SessionEntryPoint;
		status: SessionStatus;
		exerciseCount: number;
		completedCount: number;
		currentIndex: number;
		startedAt: string;
		completedAt: string | null;
		lastActivityAt: string;
		totalDurationSeconds: number | null;
		totalPausedSeconds: number;
		totalScore: number | null;
		totalPointsEarned: number | null;
		totalMaxPoints: number | null;
		hintsUsedTotal: number;
	}>;
}>;

/**
 * Request body for POST /api/exercise-sessions
 */
export type CreateExerciseSessionRequest = Readonly<{
	exerciseIds: readonly string[];
	entryPoint: SessionEntryPoint;
	moduleId?: string;
	dailyAssignmentId?: string;
}>;

/**
 * Request body for PATCH /api/exercise-sessions/:id
 */
export type UpdateExerciseSessionRequest = Readonly<{
	status?: SessionStatus;
	currentIndex?: number;
	completedCount?: number;
	totalPausedSeconds?: number;
	hintsUsedTotal?: number;
	totalScore?: number;
	totalPointsEarned?: number;
	totalMaxPoints?: number;
}>;
