import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import * as apiModule from "@/lib/api";
import type { GetExerciseResponse, ListExercisesResponse } from "@/lib/api/types/exercise";
import { exerciseQueryKey, useExercise, useExercises } from "./use-exercise";

const mockExerciseResponse: GetExerciseResponse = {
	success: true,
	exercise: {
		id: "ex-123",
		title: "Understanding Confirmation Bias",
		slug: "understanding-confirmation-bias",
		description: "Learn to recognize confirmation bias in everyday decisions.",
		instructions: "Read the scenario and answer the questions.",
		instructionsShort: "Answer the questions",
		exerciseType: "multiple_choice",
		content: {
			question: "What is confirmation bias?",
			options: [
				{ id: "opt-1", text: "Seeking evidence that confirms beliefs" },
				{ id: "opt-2", text: "Ignoring all evidence" },
			],
		},
		level: 1,
		difficultyScore: 35,
		difficulty: "easy",
		estimatedDurationSeconds: 120,
		points: 10,
		scoringType: "binary",
		scoringRubric: null,
		aiEvaluationEnabled: false,
		tags: ["bias", "cognitive"],
		biasTypes: ["confirmation"],
		hasExtendedMode: false,
		extendedContent: null,
		extendedContentLocked: false,
		isIntegrationExercise: false,
		requiredModules: null,
		completionCount: 150,
		averageScore: 78,
		averageDurationSeconds: 95,
		module: {
			id: "mod-456",
			name: "Cognitive Biases",
			slug: "cognitive-biases",
		},
	},
	userAttempts: {
		recentAttempts: [
			{
				id: "attempt-1",
				attemptNumber: 1,
				score: 100,
				pointsEarned: 10,
				status: "completed",
				durationSeconds: 90,
				completedAt: "2024-01-15T10:00:00Z",
			},
		],
		bestScore: 100,
		totalAttempts: 1,
	},
};

const mockListResponse: ListExercisesResponse = {
	success: true,
	exercises: [
		{
			id: "ex-123",
			title: "Understanding Confirmation Bias",
			slug: "understanding-confirmation-bias",
			description: "Learn to recognize confirmation bias.",
			exerciseType: "multiple_choice",
			level: 1,
			difficultyScore: 35,
			difficulty: "easy",
			estimatedDurationSeconds: 120,
			points: 10,
			tags: ["bias", "cognitive"],
			hasExtendedMode: false,
			completionCount: 150,
			averageScore: 78,
			averageDurationSeconds: 95,
			module: {
				id: "mod-456",
				name: "Cognitive Biases",
				slug: "cognitive-biases",
			},
		},
		{
			id: "ex-124",
			title: "Anchoring Effect",
			slug: "anchoring-effect",
			description: "Understand how anchoring affects decisions.",
			exerciseType: "scenario",
			level: 2,
			difficultyScore: 55,
			difficulty: "medium",
			estimatedDurationSeconds: 180,
			points: 15,
			tags: ["bias", "decision-making"],
			hasExtendedMode: true,
			completionCount: 120,
			averageScore: 72,
			averageDurationSeconds: 150,
			module: {
				id: "mod-456",
				name: "Cognitive Biases",
				slug: "cognitive-biases",
			},
		},
	],
	pagination: {
		page: 1,
		limit: 20,
		total: 2,
		totalPages: 1,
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

describe("exerciseQueryKey", () => {
	it("generates correct key structure", () => {
		expect(exerciseQueryKey.all).toEqual(["exercises"]);
		expect(exerciseQueryKey.lists()).toEqual(["exercises", "list"]);
		expect(exerciseQueryKey.list({ moduleSlug: "cognitive-biases" })).toEqual([
			"exercises",
			"list",
			{ moduleSlug: "cognitive-biases" },
		]);
		expect(exerciseQueryKey.details()).toEqual(["exercises", "detail"]);
		expect(exerciseQueryKey.detail("ex-123")).toEqual(["exercises", "detail", "ex-123"]);
	});
});

describe("useExercise", () => {
	let apiClientSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientSpy = spyOn(apiModule.apiClient, "get").mockResolvedValue(mockExerciseResponse);
	});

	afterEach(() => {
		apiClientSpy.mockRestore();
	});

	it("fetches exercise by ID", async () => {
		const { result } = renderHook(() => useExercise("ex-123"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data).toEqual(mockExerciseResponse);
		expect(apiClientSpy).toHaveBeenCalledWith("/exercises/ex-123");
	});

	it("returns exercise details", async () => {
		const { result } = renderHook(() => useExercise("ex-123"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.exercise.id).toBe("ex-123");
		expect(result.current.data?.exercise.title).toBe("Understanding Confirmation Bias");
		expect(result.current.data?.exercise.exerciseType).toBe("multiple_choice");
		expect(result.current.data?.exercise.content).toBeDefined();
	});

	it("returns user attempt history", async () => {
		const { result } = renderHook(() => useExercise("ex-123"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.userAttempts).not.toBeNull();
		expect(result.current.data?.userAttempts?.bestScore).toBe(100);
		expect(result.current.data?.userAttempts?.totalAttempts).toBe(1);
		expect(result.current.data?.userAttempts?.recentAttempts).toHaveLength(1);
	});

	it("returns null userAttempts for unauthenticated users", async () => {
		apiClientSpy.mockResolvedValue({
			...mockExerciseResponse,
			userAttempts: null,
		});

		const { result } = renderHook(() => useExercise("ex-123"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.userAttempts).toBeNull();
	});

	it("respects enabled option", async () => {
		const { result } = renderHook(() => useExercise("ex-123", { enabled: false }), {
			wrapper: createWrapper(),
		});

		expect(result.current.isLoading).toBe(false);
		expect(result.current.isFetching).toBe(false);
		expect(apiClientSpy).not.toHaveBeenCalled();
	});

	it("is disabled when exerciseId is empty", async () => {
		const { result } = renderHook(() => useExercise(""), {
			wrapper: createWrapper(),
		});

		expect(result.current.isFetching).toBe(false);
		expect(apiClientSpy).not.toHaveBeenCalled();
	});

	it("handles error state", async () => {
		apiClientSpy.mockRejectedValue(new Error("Exercise not found"));

		const { result } = renderHook(() => useExercise("invalid-id"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isError).toBe(true);
		});

		expect(result.current.error).toBeDefined();
	});

	it("returns module info", async () => {
		const { result } = renderHook(() => useExercise("ex-123"), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.exercise.module.id).toBe("mod-456");
		expect(result.current.data?.exercise.module.name).toBe("Cognitive Biases");
		expect(result.current.data?.exercise.module.slug).toBe("cognitive-biases");
	});
});

describe("useExercises", () => {
	let apiClientSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientSpy = spyOn(apiModule.apiClient, "get").mockResolvedValue(mockListResponse);
	});

	afterEach(() => {
		apiClientSpy.mockRestore();
	});

	it("fetches exercises list", async () => {
		const { result } = renderHook(() => useExercises(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data).toEqual(mockListResponse);
		expect(apiClientSpy).toHaveBeenCalledWith("/exercises?page=1&limit=20");
	});

	it("applies filters", async () => {
		const { result } = renderHook(
			() =>
				useExercises({
					page: 2,
					limit: 10,
					moduleSlug: "cognitive-biases",
					difficulty: "medium",
					level: 2,
					type: "scenario",
				}),
			{
				wrapper: createWrapper(),
			}
		);

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(apiClientSpy).toHaveBeenCalledWith(
			"/exercises?page=2&limit=10&moduleSlug=cognitive-biases&level=2&difficulty=medium&type=scenario"
		);
	});

	it("applies moduleId filter", async () => {
		const { result } = renderHook(
			() =>
				useExercises({
					moduleId: "mod-456",
				}),
			{
				wrapper: createWrapper(),
			}
		);

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(apiClientSpy).toHaveBeenCalledWith("/exercises?page=1&limit=20&moduleId=mod-456");
	});

	it("returns pagination info", async () => {
		const { result } = renderHook(() => useExercises(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.pagination.page).toBe(1);
		expect(result.current.data?.pagination.limit).toBe(20);
		expect(result.current.data?.pagination.total).toBe(2);
		expect(result.current.data?.pagination.totalPages).toBe(1);
	});

	it("returns exercises with module info", async () => {
		const { result } = renderHook(() => useExercises(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.exercises).toHaveLength(2);
		const exercises = result.current.data?.exercises;
		expect(exercises?.[0]?.module.name).toBe("Cognitive Biases");
		expect(exercises?.[1]?.module.slug).toBe("cognitive-biases");
	});

	it("respects enabled option", async () => {
		const { result } = renderHook(() => useExercises({ enabled: false }), {
			wrapper: createWrapper(),
		});

		expect(result.current.isLoading).toBe(false);
		expect(result.current.isFetching).toBe(false);
		expect(apiClientSpy).not.toHaveBeenCalled();
	});

	it("handles empty results", async () => {
		apiClientSpy.mockResolvedValue({
			success: true,
			exercises: [],
			pagination: {
				page: 1,
				limit: 20,
				total: 0,
				totalPages: 0,
			},
		});

		const { result } = renderHook(() => useExercises(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.exercises).toHaveLength(0);
		expect(result.current.data?.pagination.total).toBe(0);
	});

	it("handles error state", async () => {
		apiClientSpy.mockRejectedValue(new Error("Failed to fetch exercises"));

		const { result } = renderHook(() => useExercises(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isError).toBe(true);
		});

		expect(result.current.error).toBeDefined();
	});
});
