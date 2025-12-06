/**
 * Hook for fetching and managing an exercise session
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import type {
	AttemptResponse,
	CreateSessionRequest,
	FullSessionResponse,
	SessionEntryPoint,
	SessionExercise,
	UpdateSessionRequest,
} from "../exercise.types";
import {
	createSession,
	getActiveSession,
	getSession,
	updateSession,
} from "../services/session.service";

// Query keys
export const sessionKeys = {
	all: ["exercise-sessions"] as const,
	lists: () => [...sessionKeys.all, "list"] as const,
	list: (filters: Record<string, unknown>) => [...sessionKeys.lists(), filters] as const,
	details: () => [...sessionKeys.all, "detail"] as const,
	detail: (id: string) => [...sessionKeys.details(), id] as const,
	active: (params?: Record<string, unknown>) => [...sessionKeys.all, "active", params] as const,
};

/**
 * Hook to fetch a session by ID with full exercise details (read-only)
 */
export function useSessionQuery(sessionId: string | null) {
	return useQuery<FullSessionResponse>({
		queryKey: sessionKeys.detail(sessionId ?? ""),
		queryFn: () => {
			if (!sessionId) {
				throw new Error("Session ID is required");
			}
			return getSession(sessionId);
		},
		enabled: !!sessionId,
		staleTime: 30 * 1000, // 30 seconds
		refetchOnWindowFocus: false, // Don't refetch during exercise session
	});
}

interface UseExerciseSessionOptions {
	/** Session ID to resume */
	sessionId?: string;
	/** Exercise IDs for new session */
	exerciseIds?: string[];
	/** Entry point for new session */
	entryPoint?: SessionEntryPoint;
	/** Module ID for new session */
	moduleId?: string;
	/** Daily assignment ID */
	dailyAssignmentId?: string;
}

/**
 * Full exercise session management hook.
 * Handles session creation, fetching, navigation, and updates.
 */
export function useExerciseSession(options: UseExerciseSessionOptions) {
	const queryClient = useQueryClient();
	const {
		sessionId,
		exerciseIds,
		entryPoint = "module_practice",
		moduleId,
		dailyAssignmentId,
	} = options;

	// Local state
	const [currentIndex, setCurrentIndex] = useState(0);
	const [hintsUsed, setHintsUsed] = useState<Map<string, number>>(new Map());
	const [error, setError] = useState<string | null>(null);

	// Create session mutation
	const createMutation = useMutation({
		mutationFn: (data: CreateSessionRequest) => createSession(data),
		onSuccess: (response) => {
			queryClient.invalidateQueries({ queryKey: sessionKeys.active() });
			if (response.session) {
				queryClient.setQueryData(sessionKeys.detail(response.session.id), {
					session: response.session,
					exercises: [],
				});
			}
		},
		onError: (err) => {
			setError(err instanceof Error ? err.message : "Failed to create session");
		},
	});

	// Fetch existing session
	const sessionQuery = useQuery<FullSessionResponse>({
		queryKey: sessionKeys.detail(sessionId ?? createMutation.data?.session?.id ?? ""),
		queryFn: () => {
			const id = sessionId ?? createMutation.data?.session?.id;
			if (!id) throw new Error("No session ID");
			return getSession(id);
		},
		enabled: !!(sessionId || createMutation.data?.session?.id),
		staleTime: 30 * 1000,
		refetchOnWindowFocus: false,
	});

	// Update session mutation
	const updateMutation = useMutation({
		mutationFn: ({ id, data }: { id: string; data: UpdateSessionRequest }) =>
			updateSession(id, data),
		onSuccess: (response) => {
			queryClient.setQueryData<FullSessionResponse>(
				sessionKeys.detail(response.session.id),
				(old) => (old ? { ...old, session: response.session } : undefined)
			);
		},
		onError: (err) => {
			setError(err instanceof Error ? err.message : "Failed to update session");
		},
	});

	// Initialize session if needed
	const needsCreation = !sessionId && exerciseIds && exerciseIds.length > 0 && !createMutation.data;

	if (needsCreation && !createMutation.isPending) {
		createMutation.mutate({
			exerciseIds,
			entryPoint,
			moduleId,
			dailyAssignmentId,
		});
	}

	// Derived data
	const session = sessionQuery.data?.session ?? null;
	const exercises = sessionQuery.data?.exercises ?? [];
	const currentExercise: SessionExercise | null = exercises[currentIndex] ?? null;
	const isLoading = createMutation.isPending || sessionQuery.isLoading;
	const isSubmitting = updateMutation.isPending;

	// Actions
	const submitAttempt = useCallback(
		async (_exerciseId: string, _response: AttemptResponse) => {
			if (!session) return;
			// TODO: Call attempt API endpoint
			// For now, just update the session
			await updateMutation.mutateAsync({
				id: session.id,
				data: {
					completedCount: session.completedCount + 1,
					currentIndex: currentIndex + 1,
				},
			});
		},
		[session, currentIndex, updateMutation]
	);

	const skipExercise = useCallback(
		async (_exerciseId: string) => {
			if (!session) return;
			// TODO: Call skip API endpoint
			await updateMutation.mutateAsync({
				id: session.id,
				data: {
					currentIndex: currentIndex + 1,
				},
			});
		},
		[session, currentIndex, updateMutation]
	);

	const nextExercise = useCallback(() => {
		if (currentIndex < exercises.length - 1) {
			setCurrentIndex((prev) => prev + 1);
		}
	}, [currentIndex, exercises.length]);

	const completeSession = useCallback(async () => {
		if (!session) return;
		await updateMutation.mutateAsync({
			id: session.id,
			data: {
				status: "completed",
				// Ensure completedCount includes the final exercise
				completedCount: session.completedCount + 1,
			},
		});
		queryClient.invalidateQueries({ queryKey: sessionKeys.active() });
	}, [session, updateMutation, queryClient]);

	const abandonSession = useCallback(async () => {
		if (!session) return;
		await updateMutation.mutateAsync({
			id: session.id,
			data: { status: "abandoned" },
		});
		queryClient.invalidateQueries({ queryKey: sessionKeys.active() });
	}, [session, updateMutation, queryClient]);

	const recordHintUsed = useCallback((exerciseId: string) => {
		setHintsUsed((prev) => {
			const newMap = new Map(prev);
			const current = newMap.get(exerciseId) ?? 0;
			newMap.set(exerciseId, current + 1);
			return newMap;
		});
	}, []);

	return {
		// Data
		session,
		exercises,
		currentExercise,
		currentIndex,
		hintsUsed,

		// Status
		isLoading,
		isSubmitting,
		error,

		// Actions
		submitAttempt,
		skipExercise,
		nextExercise,
		completeSession,
		abandonSession,
		recordHintUsed,
	};
}

/**
 * Hook to check for active (in_progress) session
 */
export function useActiveSession(params?: { moduleId?: string; entryPoint?: string }) {
	return useQuery({
		queryKey: sessionKeys.active(params),
		queryFn: () => getActiveSession(params),
		staleTime: 60 * 1000, // 1 minute
	});
}

/**
 * Hook to create a new session
 */
export function useCreateSession() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: CreateSessionRequest) => createSession(data),
		onSuccess: (response) => {
			// Invalidate active session queries
			queryClient.invalidateQueries({ queryKey: sessionKeys.active() });

			// Optionally pre-populate the session detail cache
			if (response.session) {
				queryClient.setQueryData(sessionKeys.detail(response.session.id), {
					session: response.session,
					exercises: [], // Will be fetched when navigating to session
				});
			}
		},
	});
}

/**
 * Hook to update a session
 */
export function useUpdateSession(sessionId: string) {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: UpdateSessionRequest) => updateSession(sessionId, data),
		onSuccess: (response) => {
			// Update the session in cache
			queryClient.setQueryData<FullSessionResponse>(sessionKeys.detail(sessionId), (old) =>
				old
					? {
							...old,
							session: response.session,
						}
					: undefined
			);

			// If session is completed or abandoned, invalidate active queries
			if (response.session.status === "completed" || response.session.status === "abandoned") {
				queryClient.invalidateQueries({ queryKey: sessionKeys.active() });
				queryClient.invalidateQueries({ queryKey: sessionKeys.lists() });
			}
		},
	});
}

/**
 * Hook to optimistically update session progress in cache
 * Use this for immediate UI feedback before server confirms
 */
export function useOptimisticSessionUpdate(sessionId: string) {
	const queryClient = useQueryClient();

	return {
		updateProgress: (update: Partial<UpdateSessionRequest>) => {
			queryClient.setQueryData<FullSessionResponse>(sessionKeys.detail(sessionId), (old) => {
				if (!old) return old;
				return {
					...old,
					session: {
						...old.session,
						...update,
						lastActivityAt: new Date().toISOString(),
					},
				};
			});
		},
		invalidate: () => {
			queryClient.invalidateQueries({ queryKey: sessionKeys.detail(sessionId) });
		},
	};
}
