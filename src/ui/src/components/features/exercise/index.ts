/**
 * Exercise feature - main exports
 */

export type {
	ExerciseControlsBarProps,
	ExerciseTimerProps,
	HintButtonProps,
	SubmitButtonProps,
} from "./controls";
// Controls
export {
	ExerciseControlsBar,
	ExerciseTimer,
	HintButton,
	SubmitButton,
} from "./controls";
// Types
export type {
	AIFeedback,
	AttemptMatch,
	AttemptResponse,
	AttemptStatus,
	CreateSessionRequest,
	Exercise,
	ExerciseAttempt,
	ExerciseContent,
	ExerciseDifficulty,
	ExerciseOption,
	ExerciseRendererProps,
	ExerciseRendererRegistry,
	ExerciseResource,
	ExerciseSession,
	ExerciseType,
	FullSessionResponse,
	GlossaryTerm,
	MatchingPair,
	RankingItem,
	RubricScore,
	SessionActions,
	SessionContextValue,
	SessionEntryPoint,
	SessionExercise,
	SessionModule,
	SessionProgress,
	SessionResponse,
	SessionState,
	SessionStatus,
	UpdateSessionRequest,
} from "./exercise.types";
// Hooks
export {
	sessionKeys,
	useActiveSession,
	useCreateSession,
	useExerciseSession,
	useOptimisticSessionUpdate,
	useSessionQuery,
	useUpdateSession,
} from "./hooks";
export type {
	ExercisePageContentProps,
	ExerciseSessionPageProps,
	ExerciseViewProps,
	SessionHeaderProps,
} from "./page";
// Page
export {
	ExercisePageContent,
	ExerciseSessionPage,
	ExerciseView,
	SessionHeader,
} from "./page";
export type { SessionProgressBarProps } from "./progress";
// Progress components
export { SessionProgressBar } from "./progress";
// Renderers
export {
	ExerciseRenderer,
	getExerciseRenderer,
	MatchingRenderer,
	MultipleChoiceRenderer,
	OpenEndedRenderer,
	RankingRenderer,
	ReflectionRenderer,
	rendererRegistry,
	ScenarioRenderer,
	TimedDecisionRenderer,
} from "./renderers";
export type {
	ExerciseReviewItemProps,
	ReviewListProps,
	ScoreDisplayProps,
	SessionResultsProps,
	SessionSummaryProps,
	StatCardProps,
} from "./review";
// Review
export {
	ExerciseReviewItem,
	ReviewList,
	ScoreDisplay,
	SessionResults,
	SessionSummary,
	StatCard,
} from "./review";
// Services
export {
	createSession,
	getActiveSession,
	getSession,
	listSessions,
	updateSession,
} from "./services";
// Session Provider
export { SessionProvider, useSession } from "./session";
export type {
	ExerciseSidebarProps,
	ExerciseTypeInfo,
	SidebarContentProps,
	SuccessCriteria,
} from "./sidebar";
// Sidebar
export { CollapsibleSidebar, ExerciseSidebar } from "./sidebar";
