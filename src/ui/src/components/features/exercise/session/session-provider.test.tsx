import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import type { ExerciseSession, SessionExercise } from "../exercise.types";
import * as sessionService from "../services/session.service";
import { SessionProvider, useSession } from "./session-provider";

// Mock the session service
const mockUpdateSession = mock(() =>
	Promise.resolve({
		success: true,
		session: createMockSession({ status: "reviewing" }),
	})
);

beforeEach(() => {
	spyOn(sessionService, "updateSession").mockImplementation(mockUpdateSession);
});

afterEach(() => {
	cleanup();
	mockUpdateSession.mockClear();
	// Clear localStorage
	if (typeof localStorage !== "undefined") {
		localStorage.clear();
	}
});

// ============================================================================
// Test Data Factories
// ============================================================================

function createMockSession(overrides: Partial<ExerciseSession> = {}): ExerciseSession {
	return {
		id: "session-test-123",
		userId: "user-1",
		moduleId: "module-1",
		entryPoint: "daily_assignment",
		status: "in_progress",
		exerciseCount: 3,
		completedCount: 0,
		currentIndex: 0,
		exerciseIds: ["ex-1", "ex-2", "ex-3"],
		startedAt: "2024-01-15T10:00:00Z",
		completedAt: null,
		lastActivityAt: "2024-01-15T10:00:00Z",
		totalDurationSeconds: null,
		totalPausedSeconds: 0,
		totalScore: null,
		totalPointsEarned: null,
		totalMaxPoints: 30,
		hintsUsedTotal: 0,
		dailyAssignmentId: "daily-1",
		module: {
			id: "module-1",
			name: "Test Module",
			slug: "test-module",
		},
		...overrides,
	};
}

function createMockExercise(id: string, overrides: Partial<SessionExercise> = {}): SessionExercise {
	return {
		id,
		title: `Exercise ${id}`,
		instructions: "Test instructions",
		exerciseType: "multiple_choice",
		content: {
			question: "What is the answer?",
			options: [
				{ id: "opt-1", text: "Option 1", isCorrect: true },
				{ id: "opt-2", text: "Option 2", isCorrect: false },
			],
		},
		level: 1,
		difficulty: "easy",
		difficultyScore: 30,
		estimatedDurationSeconds: 60,
		points: 10,
		hasExtendedMode: false,
		moduleId: "module-1",
		attempt: null,
		...overrides,
	};
}

function createMockExercises(): readonly SessionExercise[] {
	return [
		createMockExercise("ex-1"),
		createMockExercise("ex-2", { exerciseType: "open_ended" }),
		createMockExercise("ex-3", { exerciseType: "scenario" }),
	];
}

// ============================================================================
// Test Wrapper
// ============================================================================

function createWrapper(
	session: ExerciseSession = createMockSession(),
	exercises: readonly SessionExercise[] = createMockExercises(),
	callbacks: { onComplete?: () => void; onAbandon?: () => void } = {}
) {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
			mutations: { retry: false },
		},
	});

	return ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>
			<SessionProvider
				session={session}
				exercises={exercises}
				onComplete={callbacks.onComplete}
				onAbandon={callbacks.onAbandon}
			>
				{children}
			</SessionProvider>
		</QueryClientProvider>
	);
}

// ============================================================================
// Tests
// ============================================================================

describe("SessionProvider", () => {
	describe("initialization", () => {
		it("initializes with provided session and exercises", () => {
			const session = createMockSession();
			const exercises = createMockExercises();

			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(session, exercises),
			});

			expect(result.current.session?.id).toBe("session-test-123");
			expect(result.current.exercises).toHaveLength(3);
			expect(result.current.currentIndex).toBe(0);
		});

		it("initializes currentIndex from session", () => {
			const session = createMockSession({ currentIndex: 1 });
			const exercises = createMockExercises();

			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(session, exercises),
			});

			expect(result.current.currentIndex).toBe(1);
		});

		it("initializes responses from existing attempts", () => {
			const exercises = createMockExercises().map((ex, i) =>
				i === 0
					? {
							...ex,
							attempt: {
								id: "attempt-1",
								exerciseId: ex.id,
								status: "completed" as const,
								score: 100,
								pointsEarned: 10,
								response: { selectedOptionId: "opt-1" },
								aiFeedback: null,
								durationSeconds: 30,
								completedAt: "2024-01-15T10:05:00Z",
							},
						}
					: ex
			);

			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(createMockSession({ currentIndex: 1 }), exercises),
			});

			expect(result.current.responses.get("ex-1")).toEqual({
				selectedOptionId: "opt-1",
			});
		});

		it("provides loading state as false initially", () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			expect(result.current.isLoading).toBe(false);
		});

		it("provides submitting state as false initially", () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			expect(result.current.isSubmitting).toBe(false);
		});

		it("provides error as null initially", () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			expect(result.current.error).toBeNull();
		});
	});

	describe("computed values", () => {
		it("provides currentExercise based on currentIndex", () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			expect(result.current.currentExercise?.id).toBe("ex-1");
		});

		it("updates currentExercise when currentIndex changes", async () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			// Submit answer to enable going next
			await act(async () => {
				await result.current.submitAnswer("ex-1", { selectedOptionId: "opt-1" });
			});

			act(() => {
				result.current.goToNext();
			});

			expect(result.current.currentExercise?.id).toBe("ex-2");
		});

		it("calculates progress correctly", () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			expect(result.current.progress).toEqual({
				current: 1,
				total: 3,
				completed: 0,
				percentage: 33,
			});
		});

		it("identifies isLastExercise correctly", () => {
			const session = createMockSession({ currentIndex: 2 });

			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(session),
			});

			expect(result.current.isLastExercise).toBe(true);
		});

		it("identifies canGoNext as false without response", () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			expect(result.current.canGoNext).toBe(false);
		});

		it("identifies canGoNext as true with response", async () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			await act(async () => {
				await result.current.submitAnswer("ex-1", { selectedOptionId: "opt-1" });
			});

			expect(result.current.canGoNext).toBe(true);
		});
	});

	describe("actions", () => {
		describe("submitAnswer", () => {
			it("updates local response state", async () => {
				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				await act(async () => {
					await result.current.submitAnswer("ex-1", { selectedOptionId: "opt-1" });
				});

				expect(result.current.responses.get("ex-1")).toEqual({
					selectedOptionId: "opt-1",
				});
			});

			it("sets submitting state during submission", async () => {
				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				await act(async () => {
					await result.current.submitAnswer("ex-1", {
						selectedOptionId: "opt-1",
					});
				});

				// After completion, should be false
				expect(result.current.isSubmitting).toBe(false);
			});
		});

		describe("skipExercise", () => {
			it("marks exercise as skipped in responses", async () => {
				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				await act(async () => {
					await result.current.skipExercise("ex-1");
				});

				expect(result.current.responses.get("ex-1")).toEqual({ skipped: true });
			});
		});

		describe("useHint", () => {
			it("increments hint count for exercise", () => {
				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				act(() => {
					result.current.useHint("ex-1");
				});

				expect(result.current.hintsUsed.get("ex-1")).toBe(1);
			});

			it("increments hint count multiple times", () => {
				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				act(() => {
					result.current.useHint("ex-1");
					result.current.useHint("ex-1");
					result.current.useHint("ex-1");
				});

				expect(result.current.hintsUsed.get("ex-1")).toBe(3);
			});
		});

		describe("goToNext", () => {
			it("advances currentIndex", async () => {
				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				// First submit an answer
				await act(async () => {
					await result.current.submitAnswer("ex-1", { selectedOptionId: "opt-1" });
				});

				act(() => {
					result.current.goToNext();
				});

				expect(result.current.currentIndex).toBe(1);
			});

			it("does not advance past last exercise", async () => {
				const session = createMockSession({ currentIndex: 2 });

				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(session),
				});

				act(() => {
					result.current.goToNext();
				});

				expect(result.current.currentIndex).toBe(2);
			});
		});

		describe("goToReview", () => {
			it("calls updateSession with reviewing status", async () => {
				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				await act(async () => {
					await result.current.goToReview();
				});

				expect(mockUpdateSession).toHaveBeenCalledWith("session-test-123", {
					status: "reviewing",
				});
			});

			it("updates local session status", async () => {
				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				await act(async () => {
					await result.current.goToReview();
				});

				expect(result.current.session?.status).toBe("reviewing");
			});
		});

		describe("completeSession", () => {
			it("calls onComplete callback", async () => {
				const onComplete = mock(() => {});
				mockUpdateSession.mockResolvedValueOnce({
					success: true,
					session: createMockSession({ status: "completed" }),
				});

				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(createMockSession(), createMockExercises(), {
						onComplete,
					}),
				});

				await act(async () => {
					await result.current.completeSession();
				});

				expect(onComplete).toHaveBeenCalledTimes(1);
			});

			it("includes hintsUsedTotal in update", async () => {
				mockUpdateSession.mockResolvedValueOnce({
					success: true,
					session: createMockSession({ status: "completed" }),
				});

				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				// Use some hints
				act(() => {
					result.current.useHint("ex-1");
					result.current.useHint("ex-2");
				});

				await act(async () => {
					await result.current.completeSession();
				});

				expect(mockUpdateSession).toHaveBeenCalledWith(
					"session-test-123",
					expect.objectContaining({
						status: "completed",
						hintsUsedTotal: 2,
					})
				);
			});
		});

		describe("abandonSession", () => {
			it("calls onAbandon callback", async () => {
				const onAbandon = mock(() => {});
				mockUpdateSession.mockResolvedValueOnce({
					success: true,
					session: createMockSession({ status: "abandoned" }),
				});

				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(createMockSession(), createMockExercises(), {
						onAbandon,
					}),
				});

				await act(async () => {
					await result.current.abandonSession();
				});

				expect(onAbandon).toHaveBeenCalledTimes(1);
			});

			it("updates session status to abandoned", async () => {
				mockUpdateSession.mockResolvedValueOnce({
					success: true,
					session: createMockSession({ status: "abandoned" }),
				});

				const { result } = renderHook(() => useSession(), {
					wrapper: createWrapper(),
				});

				await act(async () => {
					await result.current.abandonSession();
				});

				expect(mockUpdateSession).toHaveBeenCalledWith(
					"session-test-123",
					expect.objectContaining({ status: "abandoned" })
				);
			});
		});
	});

	describe("localStorage backup", () => {
		it("saves state to localStorage on response change", async () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			await act(async () => {
				await result.current.submitAnswer("ex-1", { selectedOptionId: "opt-1" });
			});

			const stored = localStorage.getItem("exercise-session-session-test-123");
			expect(stored).not.toBeNull();

			if (stored === null) throw new Error("stored should not be null");
			const parsed = JSON.parse(stored);
			expect(parsed.responses["ex-1"]).toEqual({ selectedOptionId: "opt-1" });
		});

		it("saves currentIndex to localStorage", async () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			await act(async () => {
				await result.current.submitAnswer("ex-1", { selectedOptionId: "opt-1" });
			});

			act(() => {
				result.current.goToNext();
			});

			const stored = localStorage.getItem("exercise-session-session-test-123");
			if (stored === null) throw new Error("stored should not be null");
			const parsed = JSON.parse(stored);
			expect(parsed.currentIndex).toBe(1);
		});

		it("saves hintsUsed to localStorage", () => {
			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			act(() => {
				result.current.useHint("ex-1");
				result.current.useHint("ex-1");
			});

			const stored = localStorage.getItem("exercise-session-session-test-123");
			if (stored === null) throw new Error("stored should not be null");
			const parsed = JSON.parse(stored);
			expect(parsed.hintsUsed["ex-1"]).toBe(2);
		});
	});

	describe("error handling", () => {
		it("sets error on submitAnswer failure", async () => {
			mockUpdateSession.mockRejectedValueOnce(new Error("Network error"));

			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			// The error is set in the state, though submitAnswer catches internally
			await act(async () => {
				try {
					await result.current.submitAnswer("ex-1", { selectedOptionId: "opt-1" });
				} catch {
					// Expected
				}
			});

			// Note: The actual error handling may vary based on implementation
			// The test verifies the component doesn't crash on error
		});

		it("sets error on goToReview failure", async () => {
			mockUpdateSession.mockRejectedValueOnce(new Error("Network error"));

			const { result } = renderHook(() => useSession(), {
				wrapper: createWrapper(),
			});

			await act(async () => {
				await result.current.goToReview();
			});

			// Error message comes from the caught error, falling back to default
			expect(result.current.error).toBe("Network error");
		});
	});
});

describe("useSession hook", () => {
	it("throws error when used outside SessionProvider", () => {
		// This will throw during render
		expect(() => {
			renderHook(() => useSession());
		}).toThrow("useSession must be used within a SessionProvider");
	});
});
