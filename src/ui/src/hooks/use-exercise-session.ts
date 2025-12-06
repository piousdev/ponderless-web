import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import type {
	CreateExerciseSessionRequest,
	CreateExerciseSessionResponse,
	GetActiveSessionResponse,
	GetExerciseSessionResponse,
	ListExerciseSessionsResponse,
	SessionEntryPoint,
	UpdateExerciseSessionRequest,
	UpdateExerciseSessionResponse,
} from "@/lib/api/types/exercise-session";

/**
 * Query keys for exercise sessions
 */
export const exerciseSessionQueryKey = {
	all: ["exercise-sessions"] as const,
	lists: () => [...exerciseSessionQueryKey.all, "list"] as const,
	list: (filters?: { status?: string; moduleId?: string; entryPoint?: SessionEntryPoint }) =>
		[...exerciseSessionQueryKey.lists(), filters] as const,
	details: () => [...exerciseSessionQueryKey.all, "detail"] as const,
	detail: (id: string) => [...exerciseSessionQueryKey.details(), id] as const,
	active: (params?: { moduleId?: string; entryPoint?: SessionEntryPoint }) =>
		[...exerciseSessionQueryKey.all, "active", params] as const,
} as const;

/**
 * Options for useExerciseSession hook
 */
export interface UseExerciseSessionOptions {
	readonly enabled?: boolean;
}

/**
 * Options for useExerciseSessions (list) hook
 */
export interface UseExerciseSessionsOptions {
	readonly enabled?: boolean;
	readonly page?: number;
	readonly limit?: number;
	readonly status?: string;
	readonly moduleId?: string;
	readonly entryPoint?: SessionEntryPoint;
}

/**
 * Options for useActiveSession hook
 */
export interface UseActiveSessionOptions {
	readonly enabled?: boolean;
	readonly moduleId?: string;
	readonly entryPoint?: SessionEntryPoint;
}

/**
 * Hook to fetch a single exercise session by ID
 *
 * Returns the session with all exercises and their attempt data.
 *
 * @example
 * ```tsx
 * const { data, isLoading, error } = useExerciseSession(sessionId);
 *
 * if (data) {
 *   const { session, exercises } = data;
 *   return <ExerciseRenderer exercise={exercises[session.currentIndex]} />;
 * }
 * ```
 */
export function useExerciseSession(sessionId: string, options?: UseExerciseSessionOptions) {
	return useQuery({
		queryKey: exerciseSessionQueryKey.detail(sessionId),
		queryFn: async () => {
			const response = await apiClient.get<GetExerciseSessionResponse>(
				`/exercise-sessions/${sessionId}`
			);
			return response;
		},
		staleTime: 30 * 1000, // 30 seconds
		gcTime: 5 * 60 * 1000, // 5 minutes
		enabled: (options?.enabled ?? true) && Boolean(sessionId),
	});
}

/**
 * Hook to list exercise sessions with pagination and filtering
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useExerciseSessions({
 *   status: 'completed',
 *   page: 1,
 *   limit: 10,
 * });
 *
 * if (data) {
 *   return <SessionsList sessions={data.sessions} />;
 * }
 * ```
 */
export function useExerciseSessions(options?: UseExerciseSessionsOptions) {
	const { enabled = true, page = 1, limit = 10, status, moduleId, entryPoint } = options ?? {};

	return useQuery({
		queryKey: exerciseSessionQueryKey.list({ status, moduleId, entryPoint }),
		queryFn: async () => {
			const params = new URLSearchParams();
			params.set("page", page.toString());
			params.set("limit", limit.toString());
			if (status) params.set("status", status);
			if (moduleId) params.set("moduleId", moduleId);
			if (entryPoint) params.set("entryPoint", entryPoint);

			const response = await apiClient.get<ListExerciseSessionsResponse>(
				`/exercise-sessions?${params.toString()}`
			);
			return response;
		},
		staleTime: 60 * 1000, // 1 minute
		gcTime: 5 * 60 * 1000, // 5 minutes
		enabled,
	});
}

/**
 * Hook to get the active (in_progress) session for resumption
 *
 * Useful for checking if user has an incomplete session before starting a new one.
 *
 * @example
 * ```tsx
 * const { data } = useActiveSession({ moduleId: 'some-module-id' });
 *
 * if (data?.session) {
 *   return <ResumeSessionPrompt session={data.session} />;
 * }
 * ```
 */
export function useActiveSession(options?: UseActiveSessionOptions) {
	const { enabled = true, moduleId, entryPoint } = options ?? {};

	return useQuery({
		queryKey: exerciseSessionQueryKey.active({ moduleId, entryPoint }),
		queryFn: async () => {
			const params = new URLSearchParams();
			if (moduleId) params.set("moduleId", moduleId);
			if (entryPoint) params.set("entryPoint", entryPoint);

			const queryString = params.toString();
			const url = queryString
				? `/exercise-sessions/active?${queryString}`
				: "/exercise-sessions/active";

			const response = await apiClient.get<GetActiveSessionResponse>(url);
			return response;
		},
		staleTime: 30 * 1000, // 30 seconds
		gcTime: 5 * 60 * 1000, // 5 minutes
		enabled,
	});
}

/**
 * Hook to create a new exercise session
 *
 * If an in_progress session with the same exercises exists, it will be returned
 * instead (idempotent behavior). Check `resumed` in the response.
 *
 * @example
 * ```tsx
 * const createSession = useCreateExerciseSession();
 *
 * const handleStartSession = async () => {
 *   const result = await createSession.mutateAsync({
 *     exerciseIds: ['ex-1', 'ex-2', 'ex-3'],
 *     entryPoint: 'daily',
 *     moduleId: 'module-id',
 *   });
 *
 *   if (result.resumed) {
 *     console.log('Resuming existing session');
 *   }
 *
 *   navigate(`/exercise/${result.session.id}`);
 * };
 * ```
 */
export function useCreateExerciseSession() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (data: CreateExerciseSessionRequest) => {
			const response = await apiClient.post<CreateExerciseSessionResponse>(
				"/exercise-sessions",
				data
			);
			return response;
		},
		onSuccess: () => {
			// Invalidate lists and active session cache
			queryClient.invalidateQueries({ queryKey: exerciseSessionQueryKey.lists() });
			queryClient.invalidateQueries({ queryKey: exerciseSessionQueryKey.active() });
		},
	});
}

/**
 * Hook to update an exercise session
 *
 * Used for progress updates, status transitions, and timing.
 *
 * @example
 * ```tsx
 * const updateSession = useUpdateExerciseSession();
 *
 * // Update progress
 * const handleNextExercise = () => {
 *   updateSession.mutate({
 *     sessionId,
 *     data: {
 *       currentIndex: currentIndex + 1,
 *       completedCount: completedCount + 1,
 *     },
 *   });
 * };
 *
 * // Complete session
 * const handleFinish = () => {
 *   updateSession.mutate({
 *     sessionId,
 *     data: { status: 'reviewing' },
 *   });
 * };
 * ```
 */
export function useUpdateExerciseSession() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async ({
			sessionId,
			data,
		}: {
			sessionId: string;
			data: UpdateExerciseSessionRequest;
		}) => {
			const response = await apiClient.patch<UpdateExerciseSessionResponse>(
				`/exercise-sessions/${sessionId}`,
				data
			);
			return response;
		},
		onSuccess: (_, variables) => {
			// Invalidate the specific session detail
			queryClient.invalidateQueries({
				queryKey: exerciseSessionQueryKey.detail(variables.sessionId),
			});
			// Invalidate lists in case status changed
			queryClient.invalidateQueries({ queryKey: exerciseSessionQueryKey.lists() });
			// Invalidate active session in case it's no longer active
			queryClient.invalidateQueries({ queryKey: exerciseSessionQueryKey.active() });
		},
	});
}
