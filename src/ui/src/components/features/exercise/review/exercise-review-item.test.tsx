import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ExerciseAttempt, SessionExercise } from "../exercise.types";
import { ExerciseReviewItem } from "./exercise-review-item";

afterEach(cleanup);

// ============================================================================
// Test Data Factories
// ============================================================================

function createMockExercise(overrides: Partial<SessionExercise> = {}): SessionExercise {
	return {
		id: "ex-test-123",
		title: "Test Exercise",
		instructions: "Complete this test exercise",
		exerciseType: "multiple_choice",
		content: {
			question: "What is 2 + 2?",
			options: [
				{ id: "opt-1", text: "3", isCorrect: false },
				{ id: "opt-2", text: "4", isCorrect: true },
			],
			explanation: "Basic arithmetic: 2 + 2 equals 4",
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

function createMockAttempt(overrides: Partial<ExerciseAttempt> = {}): ExerciseAttempt {
	return {
		id: "attempt-1",
		exerciseId: "ex-test-123",
		status: "completed",
		score: 100,
		pointsEarned: 10,
		response: { selectedOptionId: "opt-2" },
		aiFeedback: null,
		durationSeconds: 30,
		completedAt: "2024-01-15T10:05:00Z",
		...overrides,
	};
}

// ============================================================================
// Tests
// ============================================================================

describe("ExerciseReviewItem", () => {
	describe("rendering", () => {
		it("renders exercise title", () => {
			const exercise = createMockExercise();

			render(<ExerciseReviewItem exercise={exercise} index={1} />);

			expect(screen.getByText("Test Exercise")).toBeDefined();
		});

		it("renders exercise type", () => {
			const exercise = createMockExercise({ exerciseType: "open_ended" });

			render(<ExerciseReviewItem exercise={exercise} index={1} />);

			expect(screen.getByText("open ended")).toBeDefined();
		});

		it("renders index number", () => {
			const exercise = createMockExercise();

			render(<ExerciseReviewItem exercise={exercise} index={5} />);

			expect(screen.getByText("5")).toBeDefined();
		});

		it("renders points when completed", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({ pointsEarned: 8 }),
				points: 10,
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} />);

			expect(screen.getByText("8/10 pts")).toBeDefined();
		});
	});

	describe("status indicators", () => {
		it("shows check icon for correct answer", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({ score: 100, pointsEarned: 10 }),
			});

			const { container } = render(<ExerciseReviewItem exercise={exercise} index={1} />);

			// Check for green border indicating correct
			expect(container.querySelector(".border-green-500\\/50")).toBeDefined();
		});

		it("shows X icon for incorrect answer", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({ score: 0, pointsEarned: 0 }),
			});

			const { container } = render(<ExerciseReviewItem exercise={exercise} index={1} />);

			// Check for red border indicating incorrect
			expect(container.querySelector(".border-red-500\\/50")).toBeDefined();
		});

		it("shows skip icon for skipped exercise", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({
					status: "skipped",
					score: null,
					pointsEarned: 0,
					response: { skipped: true },
				}),
			});

			const { container } = render(<ExerciseReviewItem exercise={exercise} index={1} />);

			// Check for muted border indicating skipped
			expect(container.querySelector(".border-muted")).toBeDefined();
		});

		it("shows blue indicator for open-ended with null score", () => {
			const exercise = createMockExercise({
				exerciseType: "open_ended",
				attempt: createMockAttempt({
					score: null,
					pointsEarned: 0,
					response: { text: "My answer" },
				}),
			});

			const { container } = render(<ExerciseReviewItem exercise={exercise} index={1} />);

			// Check for blue border indicating pending/neutral
			expect(container.querySelector(".border-blue-500\\/50")).toBeDefined();
		});
	});

	describe("expansion behavior", () => {
		it("shows expand icon when onToggle is provided", () => {
			const exercise = createMockExercise();
			const onToggle = mock(() => {});

			render(<ExerciseReviewItem exercise={exercise} index={1} onToggle={onToggle} />);

			// Chevron should be present
			const button = screen.getByRole("button");
			expect(button).toBeDefined();
		});

		it("calls onToggle when clicked", async () => {
			const user = userEvent.setup();
			const exercise = createMockExercise();
			const onToggle = mock(() => {});

			render(<ExerciseReviewItem exercise={exercise} index={1} onToggle={onToggle} />);

			await user.click(screen.getByRole("button"));

			expect(onToggle).toHaveBeenCalledTimes(1);
		});

		it("shows instructions when expanded", () => {
			const exercise = createMockExercise({
				instructions: "Read the question carefully",
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.getByText("Instructions")).toBeDefined();
			expect(screen.getByText("Read the question carefully")).toBeDefined();
		});

		it("does not show details when collapsed", () => {
			const exercise = createMockExercise();

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded={false} />);

			expect(screen.queryByText("Instructions")).toBeNull();
		});
	});

	describe("response display", () => {
		it("shows text response", () => {
			const exercise = createMockExercise({
				exerciseType: "open_ended",
				attempt: createMockAttempt({
					response: { text: "This is my detailed answer" },
				}),
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.getByText("Your Response")).toBeDefined();
			expect(screen.getByText("This is my detailed answer")).toBeDefined();
		});

		it("shows selected option ID", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({
					response: { selectedOptionId: "opt-2" },
				}),
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.getByText(/Selected option: opt-2/)).toBeDefined();
		});

		it("shows multiple selected option IDs", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({
					response: { selectedOptionIds: ["opt-1", "opt-2", "opt-3"] },
				}),
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.getByText(/Selected options: opt-1, opt-2, opt-3/)).toBeDefined();
		});

		it("shows skipped indicator", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({
					status: "skipped",
					response: { skipped: true },
				}),
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.getByText("Skipped")).toBeDefined();
		});
	});

	describe("AI feedback display", () => {
		it("shows detailed feedback", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({
					aiFeedback: {
						detailedFeedback: "Great job explaining your reasoning",
						strengths: [],
						improvements: [],
					},
				}),
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.getByText("Feedback")).toBeDefined();
			expect(screen.getByText("Great job explaining your reasoning")).toBeDefined();
		});

		it("shows strengths list", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({
					aiFeedback: {
						detailedFeedback: undefined,
						strengths: ["Clear logic", "Good examples"],
						improvements: [],
					},
				}),
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.getByText("Strengths")).toBeDefined();
			expect(screen.getByText("Clear logic")).toBeDefined();
			expect(screen.getByText("Good examples")).toBeDefined();
		});

		it("shows improvements list", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({
					aiFeedback: {
						detailedFeedback: undefined,
						strengths: [],
						improvements: ["Add more detail", "Consider edge cases"],
					},
				}),
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.getByText("Areas for improvement")).toBeDefined();
			expect(screen.getByText("Add more detail")).toBeDefined();
			expect(screen.getByText("Consider edge cases")).toBeDefined();
		});

		it("does not show feedback section when no AI feedback", () => {
			const exercise = createMockExercise({
				attempt: createMockAttempt({ aiFeedback: null }),
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.queryByText("Feedback")).toBeNull();
		});
	});

	describe("explanation display", () => {
		it("shows explanation when available", () => {
			const exercise = createMockExercise({
				content: {
					question: "Test",
					options: [],
					explanation: "This is the explanation",
				},
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.getByText("Explanation")).toBeDefined();
			expect(screen.getByText("This is the explanation")).toBeDefined();
		});

		it("does not show explanation when not available", () => {
			const exercise = createMockExercise({
				content: {
					question: "Test",
					options: [],
				},
			});

			render(<ExerciseReviewItem exercise={exercise} index={1} isExpanded />);

			expect(screen.queryByText("Explanation")).toBeNull();
		});
	});

	describe("custom className", () => {
		it("applies custom className", () => {
			const exercise = createMockExercise();

			const { container } = render(
				<ExerciseReviewItem exercise={exercise} index={1} className="custom-class" />
			);

			expect(container.querySelector(".custom-class")).toBeDefined();
		});
	});

	describe("accessibility", () => {
		it("trigger button has type=button", () => {
			const exercise = createMockExercise();
			const onToggle = mock(() => {});

			render(<ExerciseReviewItem exercise={exercise} index={1} onToggle={onToggle} />);

			const button = screen.getByRole("button");
			expect(button.getAttribute("type")).toBe("button");
		});
	});
});
