"use client";

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useReducer,
	useRef,
} from "react";
import type {
	AttemptResponse,
	ExerciseSession,
	SessionActions,
	SessionContextValue,
	SessionExercise,
	SessionProgress,
	SessionState,
} from "../exercise.types";
import { useOptimisticSessionUpdate, useUpdateSession } from "../hooks/use-exercise-session";

// ============================================================================
// State Reducer
// ============================================================================

type SessionAction =
	| { type: "SET_LOADING"; payload: boolean }
	| { type: "SET_SUBMITTING"; payload: boolean }
	| { type: "SET_ERROR"; payload: string | null }
	| { type: "SET_SESSION"; payload: ExerciseSession }
	| { type: "SET_EXERCISES"; payload: readonly SessionExercise[] }
	| { type: "SET_CURRENT_INDEX"; payload: number }
	| { type: "UPDATE_RESPONSE"; payload: { exerciseId: string; response: AttemptResponse } }
	| { type: "USE_HINT"; payload: string }
	| {
			type: "COMPLETE_EXERCISE";
			payload: { exerciseId: string; attempt: SessionExercise["attempt"] };
	  };

function sessionReducer(state: SessionState, action: SessionAction): SessionState {
	switch (action.type) {
		case "SET_LOADING":
			return { ...state, isLoading: action.payload };

		case "SET_SUBMITTING":
			return { ...state, isSubmitting: action.payload };

		case "SET_ERROR":
			return { ...state, error: action.payload };

		case "SET_SESSION":
			return { ...state, session: action.payload };

		case "SET_EXERCISES":
			return { ...state, exercises: action.payload };

		case "SET_CURRENT_INDEX":
			return { ...state, currentIndex: action.payload };

		case "UPDATE_RESPONSE": {
			const newResponses = new Map(state.responses);
			newResponses.set(action.payload.exerciseId, action.payload.response);
			return { ...state, responses: newResponses };
		}

		case "USE_HINT": {
			const newHints = new Map(state.hintsUsed);
			const currentHints = newHints.get(action.payload) ?? 0;
			newHints.set(action.payload, currentHints + 1);
			return { ...state, hintsUsed: newHints };
		}

		case "COMPLETE_EXERCISE": {
			const newExercises = state.exercises.map((ex) =>
				ex.id === action.payload.exerciseId ? { ...ex, attempt: action.payload.attempt } : ex
			);
			return { ...state, exercises: newExercises };
		}

		default:
			return state;
	}
}

// ============================================================================
// Context
// ============================================================================

const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
	const context = useContext(SessionContext);
	if (!context) {
		throw new Error("useSession must be used within a SessionProvider");
	}
	return context;
}

// ============================================================================
// Provider Props
// ============================================================================

interface SessionProviderProps {
	readonly session: ExerciseSession;
	readonly exercises: readonly SessionExercise[];
	readonly children: React.ReactNode;
	readonly onComplete?: () => void;
	readonly onAbandon?: () => void;
}

// ============================================================================
// Provider Component
// ============================================================================

export function SessionProvider({
	session: initialSession,
	exercises: initialExercises,
	children,
	onComplete,
	onAbandon,
}: SessionProviderProps) {
	// Initialize state from props
	const initialState: SessionState = useMemo(
		() => ({
			session: initialSession,
			exercises: initialExercises,
			currentIndex: initialSession.currentIndex,
			responses: new Map(
				initialExercises
					.filter(
						(ex): ex is SessionExercise & { attempt: { response: AttemptResponse } } =>
							ex.attempt?.response !== undefined && ex.attempt?.response !== null
					)
					.map((ex) => [ex.id, ex.attempt.response])
			),
			hintsUsed: new Map(
				initialExercises
					.filter(
						(ex): ex is SessionExercise & { attempt: { response: { hintsUsed: number } } } =>
							typeof ex.attempt?.response?.hintsUsed === "number"
					)
					.map((ex) => [ex.id, ex.attempt.response.hintsUsed])
			),
			isLoading: false,
			isSubmitting: false,
			error: null,
		}),
		[initialSession, initialExercises]
	);

	const [state, dispatch] = useReducer(sessionReducer, initialState);

	// API hooks
	const { mutateAsync: updateSession } = useUpdateSession(initialSession.id);
	const { updateProgress } = useOptimisticSessionUpdate(initialSession.id);

	// Timer management
	const pauseStartRef = useRef<number | null>(null);
	const totalPausedRef = useRef<number>(initialSession.totalPausedSeconds);

	// ============================================================================
	// Actions
	// ============================================================================

	const submitAnswer = useCallback(
		async (exerciseId: string, response: AttemptResponse) => {
			dispatch({ type: "SET_SUBMITTING", payload: true });
			dispatch({ type: "SET_ERROR", payload: null });

			try {
				// Update local state immediately
				dispatch({ type: "UPDATE_RESPONSE", payload: { exerciseId, response } });

				// TODO: Call attempt API to submit the answer
				// For now, we'll just update local state
				// In full implementation, this would:
				// 1. Create/update attempt via /api/attempts
				// 2. Update session progress via /api/exercise-sessions/:id

				const completedCount = state.exercises.filter(
					(ex) => ex.attempt?.status === "completed" || ex.id === exerciseId
				).length;

				// Optimistic update
				updateProgress({
					completedCount,
					currentIndex: state.currentIndex,
				});
			} catch (error) {
				dispatch({
					type: "SET_ERROR",
					payload: error instanceof Error ? error.message : "Failed to submit answer",
				});
			} finally {
				dispatch({ type: "SET_SUBMITTING", payload: false });
			}
		},
		[state.exercises, state.currentIndex, updateProgress]
	);

	const skipExercise = useCallback(async (exerciseId: string) => {
		dispatch({ type: "SET_SUBMITTING", payload: true });

		try {
			// Mark as skipped in local state
			dispatch({
				type: "UPDATE_RESPONSE",
				payload: { exerciseId, response: { skipped: true } },
			});

			// TODO: Call attempt API to mark as skipped
		} catch (error) {
			dispatch({
				type: "SET_ERROR",
				payload: error instanceof Error ? error.message : "Failed to skip exercise",
			});
		} finally {
			dispatch({ type: "SET_SUBMITTING", payload: false });
		}
	}, []);

	const useHint = useCallback((exerciseId: string) => {
		dispatch({ type: "USE_HINT", payload: exerciseId });
	}, []);

	const goToNext = useCallback(() => {
		const nextIndex = state.currentIndex + 1;
		if (nextIndex < state.exercises.length) {
			dispatch({ type: "SET_CURRENT_INDEX", payload: nextIndex });
			updateProgress({ currentIndex: nextIndex });
		}
	}, [state.currentIndex, state.exercises.length, updateProgress]);

	const goToReview = useCallback(async () => {
		if (!state.session) return;
		try {
			await updateSession({ status: "reviewing" });
			dispatch({
				type: "SET_SESSION",
				payload: { ...state.session, status: "reviewing" },
			});
		} catch (error) {
			dispatch({
				type: "SET_ERROR",
				payload: error instanceof Error ? error.message : "Failed to go to review",
			});
		}
	}, [state.session, updateSession]);

	const completeSession = useCallback(async () => {
		if (!state.session) return;
		try {
			const hintsUsedTotal = Array.from(state.hintsUsed.values()).reduce((a, b) => a + b, 0);

			await updateSession({
				status: "completed",
				hintsUsedTotal,
				totalPausedSeconds: totalPausedRef.current,
			});

			dispatch({
				type: "SET_SESSION",
				payload: {
					...state.session,
					status: "completed",
					completedAt: new Date().toISOString(),
				},
			});

			onComplete?.();
		} catch (error) {
			dispatch({
				type: "SET_ERROR",
				payload: error instanceof Error ? error.message : "Failed to complete session",
			});
		}
	}, [state.session, state.hintsUsed, updateSession, onComplete]);

	const abandonSession = useCallback(async () => {
		if (!state.session) return;
		try {
			await updateSession({
				status: "abandoned",
				totalPausedSeconds: totalPausedRef.current,
			});

			dispatch({
				type: "SET_SESSION",
				payload: { ...state.session, status: "abandoned" },
			});

			onAbandon?.();
		} catch (error) {
			dispatch({
				type: "SET_ERROR",
				payload: error instanceof Error ? error.message : "Failed to abandon session",
			});
		}
	}, [state.session, updateSession, onAbandon]);

	const resumeSession = useCallback(() => {
		// Placeholder - session is already active when provider mounts
	}, []);

	const pauseTimer = useCallback(() => {
		if (pauseStartRef.current === null) {
			pauseStartRef.current = Date.now();
		}
	}, []);

	const resumeTimer = useCallback(() => {
		if (pauseStartRef.current !== null) {
			const pausedMs = Date.now() - pauseStartRef.current;
			totalPausedRef.current += Math.floor(pausedMs / 1000);
			pauseStartRef.current = null;
		}
	}, []);

	// ============================================================================
	// Handle visibility changes (pause on blur)
	// ============================================================================

	useEffect(() => {
		const handleVisibilityChange = () => {
			if (document.hidden) {
				pauseTimer();
			} else {
				resumeTimer();
			}
		};

		document.addEventListener("visibilitychange", handleVisibilityChange);
		return () => {
			document.removeEventListener("visibilitychange", handleVisibilityChange);
		};
	}, [pauseTimer, resumeTimer]);

	// ============================================================================
	// Local storage backup
	// ============================================================================

	useEffect(() => {
		if (!state.session) return;

		const backupKey = `exercise-session-${state.session.id}`;
		const backup = {
			responses: Object.fromEntries(state.responses),
			hintsUsed: Object.fromEntries(state.hintsUsed),
			currentIndex: state.currentIndex,
			savedAt: Date.now(),
		};

		try {
			localStorage.setItem(backupKey, JSON.stringify(backup));
		} catch {
			// localStorage might be full or unavailable
		}
	}, [state.session, state.responses, state.hintsUsed, state.currentIndex]);

	// ============================================================================
	// Computed values
	// ============================================================================

	const currentExercise = useMemo(
		() => state.exercises[state.currentIndex] ?? null,
		[state.exercises, state.currentIndex]
	);

	const progress: SessionProgress = useMemo(
		() => ({
			current: state.currentIndex + 1,
			total: state.exercises.length,
			completed: state.exercises.filter((ex) => ex.attempt?.status === "completed").length,
			percentage: Math.round(((state.currentIndex + 1) / state.exercises.length) * 100),
		}),
		[state.currentIndex, state.exercises]
	);

	const isLastExercise = state.currentIndex === state.exercises.length - 1;

	const canGoNext = useMemo(() => {
		if (!currentExercise) return false;
		const response = state.responses.get(currentExercise.id);
		return !!response && !response.skipped;
	}, [currentExercise, state.responses]);

	// ============================================================================
	// Context value
	// ============================================================================

	const actions: SessionActions = useMemo(
		() => ({
			submitAnswer,
			skipExercise,
			useHint,
			goToNext,
			goToReview,
			completeSession,
			abandonSession,
			resumeSession,
			pauseTimer,
			resumeTimer,
		}),
		[
			submitAnswer,
			skipExercise,
			useHint,
			goToNext,
			goToReview,
			completeSession,
			abandonSession,
			resumeSession,
			pauseTimer,
			resumeTimer,
		]
	);

	const contextValue: SessionContextValue = useMemo(
		() => ({
			...state,
			...actions,
			currentExercise,
			progress,
			isLastExercise,
			canGoNext,
		}),
		[state, actions, currentExercise, progress, isLastExercise, canGoNext]
	);

	return <SessionContext.Provider value={contextValue}>{children}</SessionContext.Provider>;
}
