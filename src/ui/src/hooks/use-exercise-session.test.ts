import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import * as apiModule from "@/lib/api";
import type {
	CreateExerciseSessionResponse,
	GetActiveSessionResponse,
	GetExerciseSessionResponse,
	ListExerciseSessionsResponse,
	UpdateExerciseSessionResponse,
} from "@/lib/api/types/exercise-session";
import {
	exerciseSessionQueryKey,
	useActiveSession,
	useCreateExerciseSession,
	useExerciseSession,
	useExerciseSessions,
	useUpdateExerciseSession,
} from "./use-exercise-session";

const mockSessionResponse: GetExerciseSessionResponse = {
	session: {
		id: "session-123",
		moduleId: "module-456",
		entryPoint: "daily",
		status: "in_progress",
		exerciseCount: 3,
		completedCount: 1,
		currentIndex: 1,
		exerciseIds: ["ex-1", "ex-2", "ex-3"],
		startedAt: "2024-01-15T10:00:00Z",
		completedAt: null,
		lastActivityAt: "2024-01-15T10:30:00Z",
		totalDurationSeconds: null,
		totalPausedSeconds: 0,
		totalScore: null,
		totalPointsEarned: null,
		totalMaxPoints: 30,
		hintsUsedTotal: 0,
		dailyAssignmentId: "daily-789",
		module: {
			id: "module-456",
			name: "Cognitive Biases",
			slug: "cognitive-biases",
		},
	},
	exercises: [
		{
			id: "ex-1",
			exerciseType: "multiple_choice",
			title: "Exercise 1",
			difficulty: "easy",
			level: 1,
			points: 10,
			content: { question: "What is?" },
			attempt: {
				id: "attempt-1",
				exerciseId: "ex-1",
				status: "completed",
				score: 100,
				pointsEarned: 10,
				response: { selectedOptionId: "opt-1" },
				aiFeedback: null,
				durationSeconds: 30,
				completedAt: "2024-01-15T10:15:00Z",
			},
		},
		{
			id: "ex-2",
			exerciseType: "open_ended",
			title: "Exercise 2",
			difficulty: "medium",
			level: 2,
			points: 10,
			content: { question: "Explain this" },
			attempt: null,
		},
		{
			id: "ex-3",
			exerciseType: "scenario",
			title: "Exercise 3",
			difficulty: "hard",
			level: 3,
			points: 10,
			content: { scenario: "You are in a meeting" },
			attempt: null,
		},
	],
};

const mockListResponse: ListExerciseSessionsResponse = {
	sessions: [
		{
			id: "session-123",
			moduleId: "module-456",
			entryPoint: "daily",
			status: "in_progress",
			exerciseCount: 3,
			completedCount: 1,
			currentIndex: 1,
			startedAt: "2024-01-15T10:00:00Z",
			completedAt: null,
			totalDurationSeconds: null,
			totalScore: null,
			totalPointsEarned: null,
			totalMaxPoints: 30,
			hintsUsedTotal: 0,
			module: {
				id: "module-456",
				name: "Cognitive Biases",
				slug: "cognitive-biases",
			},
		},
	],
	pagination: {
		page: 1,
		limit: 10,
		total: 1,
		totalPages: 1,
		hasMore: false,
	},
};

const mockActiveResponse: GetActiveSessionResponse = {
	session: {
		id: "session-123",
		moduleId: "module-456",
		entryPoint: "daily",
		status: "in_progress",
		exerciseCount: 3,
		completedCount: 1,
		currentIndex: 1,
		exerciseIds: ["ex-1", "ex-2", "ex-3"],
		startedAt: "2024-01-15T10:00:00Z",
		lastActivityAt: "2024-01-15T10:30:00Z",
		module: {
			id: "module-456",
			name: "Cognitive Biases",
			slug: "cognitive-biases",
		},
	},
};

const mockCreateResponse: CreateExerciseSessionResponse = {
	success: true,
	session: {
		id: "session-new",
		moduleId: "module-456",
		entryPoint: "daily",
		status: "in_progress",
		exerciseCount: 3,
		completedCount: 0,
		currentIndex: 0,
		exerciseIds: ["ex-1", "ex-2", "ex-3"],
		startedAt: "2024-01-15T10:00:00Z",
		totalMaxPoints: 30,
		module: {
			id: "module-456",
			name: "Cognitive Biases",
			slug: "cognitive-biases",
		},
	},
	resumed: false,
};

const mockUpdateResponse: UpdateExerciseSessionResponse = {
	success: true,
	session: {
		id: "session-123",
		moduleId: "module-456",
		entryPoint: "daily",
		status: "in_progress",
		exerciseCount: 3,
		completedCount: 2,
		currentIndex: 2,
		startedAt: "2024-01-15T10:00:00Z",
		completedAt: null,
		lastActivityAt: "2024-01-15T10:35:00Z",
		totalDurationSeconds: null,
		totalPausedSeconds: 0,
		totalScore: null,
		totalPointsEarned: null,
		totalMaxPoints: 30,
		hintsUsedTotal: 0,
	},
};

function createWrapper() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
			},
		},
	});
	return ({ children }: { children: ReactNode }) =>
		QueryClientProvider({ client: queryClient, children });
}

describe("exerciseSessionQueryKey", () => {
	it("generates correct key structure", () => {
		expect(exerciseSessionQueryKey.all).toEqual(["exercise-sessions"]);
		expect(exerciseSessionQueryKey.lists()).toEqual(["exercise-sessions", "list"]);
		expect(exerciseSessionQueryKey.list({ status: "completed" })).toEqual([
			"exercise-sessions",
			"list",
			{ status: "completed" },
		]);
		expect(exerciseSessionQueryKey.details()).toEqual(["exercise-sessions", "detail"]);
		expect(exerciseSessionQueryKey.detail("session-123")).toEqual([
			"exercise-sessions",
			"detail",
			"session-123",
		]);
		expect(exerciseSessionQueryKey.active({ moduleId: "mod-1" })).toEqual([
			"exercise-sessions",
			"active",
			{ moduleId: "mod-1" },
		]);
	});
});

describe("useExerciseSession", () => {
	let apiClientSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientSpy = spyOn(apiModule.apiClient, "get").mockResolvedValue(mockSessionResponse);
	});

	afterEach(() => {
		apiClientSpy.mockRestore();
	});

	it("fetches session by ID", async () => {
		const { result } = renderHook(() => useExerciseSession("session-123"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data).toEqual(mockSessionResponse);
		expect(apiClientSpy).toHaveBeenCalledWith("/exercise-sessions/session-123");
	});

	it("returns session and exercises", async () => {
		const { result } = renderHook(() => useExerciseSession("session-123"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.session.id).toBe("session-123");
		expect(result.current.data?.exercises).toHaveLength(3);
		const exercises = result.current.data?.exercises;
		expect(exercises?.[0]?.attempt).not.toBeNull();
		expect(exercises?.[1]?.attempt).toBeNull();
	});

	it("respects enabled option", async () => {
		const { result } = renderHook(() => useExerciseSession("session-123", { enabled: false }), {
			wrapper: createWrapper(),
		});

		expect(result.current.isLoading).toBe(false);
		expect(result.current.isFetching).toBe(false);
		expect(apiClientSpy).not.toHaveBeenCalled();
	});

	it("is disabled when sessionId is empty", async () => {
		const { result } = renderHook(() => useExerciseSession(""), {
			wrapper: createWrapper(),
		});

		expect(result.current.isFetching).toBe(false);
		expect(apiClientSpy).not.toHaveBeenCalled();
	});

	it("handles error state", async () => {
		apiClientSpy.mockRejectedValue(new Error("Session not found"));

		const { result } = renderHook(() => useExerciseSession("invalid-id"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isError).toBe(true);
		});

		expect(result.current.error).toBeDefined();
	});
});

describe("useExerciseSessions", () => {
	let apiClientSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientSpy = spyOn(apiModule.apiClient, "get").mockResolvedValue(mockListResponse);
	});

	afterEach(() => {
		apiClientSpy.mockRestore();
	});

	it("fetches sessions list", async () => {
		const { result } = renderHook(() => useExerciseSessions(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data).toEqual(mockListResponse);
		expect(apiClientSpy).toHaveBeenCalledWith("/exercise-sessions?page=1&limit=10");
	});

	it("applies filters", async () => {
		const { result } = renderHook(
			() =>
				useExerciseSessions({
					page: 2,
					limit: 20,
					status: "completed",
					moduleId: "mod-123",
				}),
			{
				wrapper: createWrapper(),
			}
		);

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(apiClientSpy).toHaveBeenCalledWith(
			"/exercise-sessions?page=2&limit=20&status=completed&moduleId=mod-123"
		);
	});

	it("returns pagination info", async () => {
		const { result } = renderHook(() => useExerciseSessions(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.pagination.page).toBe(1);
		expect(result.current.data?.pagination.total).toBe(1);
		expect(result.current.data?.pagination.hasMore).toBe(false);
	});
});

describe("useActiveSession", () => {
	let apiClientSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientSpy = spyOn(apiModule.apiClient, "get").mockResolvedValue(mockActiveResponse);
	});

	afterEach(() => {
		apiClientSpy.mockRestore();
	});

	it("fetches active session", async () => {
		const { result } = renderHook(() => useActiveSession(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data).toEqual(mockActiveResponse);
		expect(apiClientSpy).toHaveBeenCalledWith("/exercise-sessions/active");
	});

	it("applies filters", async () => {
		const { result } = renderHook(
			() =>
				useActiveSession({
					moduleId: "mod-123",
					entryPoint: "daily",
				}),
			{
				wrapper: createWrapper(),
			}
		);

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(apiClientSpy).toHaveBeenCalledWith(
			"/exercise-sessions/active?moduleId=mod-123&entryPoint=daily"
		);
	});

	it("returns null session when no active session", async () => {
		apiClientSpy.mockResolvedValue({ session: null });

		const { result } = renderHook(() => useActiveSession(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.session).toBeNull();
	});
});

describe("useCreateExerciseSession", () => {
	let apiClientPostSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientPostSpy = spyOn(apiModule.apiClient, "post").mockResolvedValue(mockCreateResponse);
	});

	afterEach(() => {
		apiClientPostSpy.mockRestore();
	});

	it("creates a new session", async () => {
		const { result } = renderHook(() => useCreateExerciseSession(), {
			wrapper: createWrapper(),
		});

		const response = await result.current.mutateAsync({
			exerciseIds: ["ex-1", "ex-2", "ex-3"],
			entryPoint: "daily",
			moduleId: "module-456",
		});

		expect(response.success).toBe(true);
		expect(response.session.id).toBe("session-new");
		expect(response.resumed).toBe(false);
		expect(apiClientPostSpy).toHaveBeenCalledWith("/exercise-sessions", {
			exerciseIds: ["ex-1", "ex-2", "ex-3"],
			entryPoint: "daily",
			moduleId: "module-456",
		});
	});

	it("returns resumed session if exists", async () => {
		apiClientPostSpy.mockResolvedValue({
			...mockCreateResponse,
			resumed: true,
		});

		const { result } = renderHook(() => useCreateExerciseSession(), {
			wrapper: createWrapper(),
		});

		const response = await result.current.mutateAsync({
			exerciseIds: ["ex-1", "ex-2", "ex-3"],
			entryPoint: "daily",
		});

		expect(response.resumed).toBe(true);
	});

	it("handles error response", async () => {
		apiClientPostSpy.mockRejectedValue(new Error("Failed to create session"));

		const { result } = renderHook(() => useCreateExerciseSession(), {
			wrapper: createWrapper(),
		});

		await expect(
			result.current.mutateAsync({
				exerciseIds: ["ex-1"],
				entryPoint: "daily",
			})
		).rejects.toThrow("Failed to create session");
	});
});

describe("useUpdateExerciseSession", () => {
	let apiClientPatchSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientPatchSpy = spyOn(apiModule.apiClient, "patch").mockResolvedValue(mockUpdateResponse);
	});

	afterEach(() => {
		apiClientPatchSpy.mockRestore();
	});

	it("updates session progress", async () => {
		const { result } = renderHook(() => useUpdateExerciseSession(), {
			wrapper: createWrapper(),
		});

		const response = await result.current.mutateAsync({
			sessionId: "session-123",
			data: {
				currentIndex: 2,
				completedCount: 2,
			},
		});

		expect(response.success).toBe(true);
		expect(response.session.currentIndex).toBe(2);
		expect(apiClientPatchSpy).toHaveBeenCalledWith("/exercise-sessions/session-123", {
			currentIndex: 2,
			completedCount: 2,
		});
	});

	it("updates session status", async () => {
		apiClientPatchSpy.mockResolvedValue({
			...mockUpdateResponse,
			session: {
				...mockUpdateResponse.session,
				status: "reviewing",
			},
		});

		const { result } = renderHook(() => useUpdateExerciseSession(), {
			wrapper: createWrapper(),
		});

		const response = await result.current.mutateAsync({
			sessionId: "session-123",
			data: { status: "reviewing" },
		});

		expect(response.session.status).toBe("reviewing");
	});

	it("handles invalid status transition", async () => {
		apiClientPatchSpy.mockRejectedValue(new Error("Invalid status transition"));

		const { result } = renderHook(() => useUpdateExerciseSession(), {
			wrapper: createWrapper(),
		});

		await expect(
			result.current.mutateAsync({
				sessionId: "session-123",
				data: { status: "completed" },
			})
		).rejects.toThrow("Invalid status transition");
	});
});
