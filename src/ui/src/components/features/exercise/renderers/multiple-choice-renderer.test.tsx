import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Exercise } from "../exercise.types";
import { MultipleChoiceRenderer } from "./multiple-choice-renderer";

afterEach(cleanup);

// ============================================================================
// Test Data Factories
// ============================================================================

function createMockExercise(overrides: Partial<Exercise> = {}): Exercise {
	return {
		id: "ex-test-123",
		title: "Test Multiple Choice",
		instructions: "Select the correct answer",
		exerciseType: "multiple_choice",
		content: {
			question: "What is the capital of France?",
			options: [
				{ id: "opt-1", text: "London", isCorrect: false },
				{ id: "opt-2", text: "Paris", isCorrect: true },
				{ id: "opt-3", text: "Berlin", isCorrect: false },
			],
			explanation: "Paris is the capital and largest city of France.",
		},
		level: 1,
		difficulty: "easy",
		difficultyScore: 20,
		estimatedDurationSeconds: 30,
		points: 5,
		hasExtendedMode: false,
		moduleId: "module-1",
		...overrides,
	};
}

function createMultiSelectExercise(): Exercise {
	return createMockExercise({
		content: {
			question: "Which of the following are European capitals?",
			options: [
				{ id: "opt-1", text: "Paris", isCorrect: true },
				{ id: "opt-2", text: "Rome", isCorrect: true },
				{ id: "opt-3", text: "Tokyo", isCorrect: false },
				{ id: "opt-4", text: "Madrid", isCorrect: true },
			],
		},
	});
}

// ============================================================================
// Tests
// ============================================================================

describe("MultipleChoiceRenderer", () => {
	describe("rendering", () => {
		it("renders the question", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			expect(screen.getByText("What is the capital of France?")).toBeDefined();
		});

		it("renders all options", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			expect(screen.getByText("London")).toBeDefined();
			expect(screen.getByText("Paris")).toBeDefined();
			expect(screen.getByText("Berlin")).toBeDefined();
		});

		it("renders options as buttons", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			const buttons = screen.getAllByRole("button");
			expect(buttons.length).toBe(3);
		});

		it("shows multi-select hint when multiple correct answers exist", () => {
			const exercise = createMultiSelectExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			expect(screen.getByText(/Select all that apply/)).toBeDefined();
		});

		it("does not show multi-select hint for single-select questions", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			expect(screen.queryByText(/Select all that apply/)).toBeNull();
		});
	});

	describe("single select behavior", () => {
		it("calls onResponseChange with selectedOptionId on click", async () => {
			const user = userEvent.setup();
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			await user.click(screen.getByText("Paris"));

			expect(onResponseChange).toHaveBeenCalledTimes(1);
			expect(onResponseChange).toHaveBeenCalledWith({ selectedOptionId: "opt-2" });
		});

		it("changes selection on different option click", async () => {
			const user = userEvent.setup();
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionId: "opt-1" }}
					onResponseChange={onResponseChange}
				/>
			);

			await user.click(screen.getByText("Paris"));

			expect(onResponseChange).toHaveBeenCalledWith(
				expect.objectContaining({ selectedOptionId: "opt-2" })
			);
		});

		it("marks selected option with aria-pressed", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionId: "opt-2" }}
					onResponseChange={onResponseChange}
				/>
			);

			const selectedButton = screen.getByText("Paris").closest("button");
			expect(selectedButton?.getAttribute("aria-pressed")).toBe("true");

			const unselectedButton = screen.getByText("London").closest("button");
			expect(unselectedButton?.getAttribute("aria-pressed")).toBe("false");
		});
	});

	describe("multi-select behavior", () => {
		it("allows multiple selections", async () => {
			const user = userEvent.setup();
			const exercise = createMultiSelectExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionIds: ["opt-1"] }}
					onResponseChange={onResponseChange}
				/>
			);

			await user.click(screen.getByText("Rome"));

			expect(onResponseChange).toHaveBeenCalledWith(
				expect.objectContaining({ selectedOptionIds: ["opt-1", "opt-2"] })
			);
		});

		it("toggles selection off when clicking selected option", async () => {
			const user = userEvent.setup();
			const exercise = createMultiSelectExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionIds: ["opt-1", "opt-2"] }}
					onResponseChange={onResponseChange}
				/>
			);

			await user.click(screen.getByText("Paris"));

			expect(onResponseChange).toHaveBeenCalledWith(
				expect.objectContaining({ selectedOptionIds: ["opt-2"] })
			);
		});

		it("shows selection count", () => {
			const exercise = createMultiSelectExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionIds: ["opt-1", "opt-2"] }}
					onResponseChange={onResponseChange}
				/>
			);

			expect(screen.getByText(/2 selected/)).toBeDefined();
		});
	});

	describe("disabled state", () => {
		it("disables all option buttons when disabled", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
					disabled
				/>
			);

			const buttons = screen.getAllByRole("button");
			for (const button of buttons) {
				expect((button as HTMLButtonElement).disabled).toBe(true);
			}
		});

		it("does not call onResponseChange when disabled", async () => {
			const user = userEvent.setup();
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
					disabled
				/>
			);

			await user.click(screen.getByText("Paris"));

			expect(onResponseChange).not.toHaveBeenCalled();
		});
	});

	describe("feedback display", () => {
		it("shows correct indicator for correct selection", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionId: "opt-2" }}
					onResponseChange={onResponseChange}
					showFeedback
				/>
			);

			expect(screen.getByText("Correct")).toBeDefined();
		});

		it("shows incorrect indicator for wrong selection", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionId: "opt-1" }}
					onResponseChange={onResponseChange}
					showFeedback
				/>
			);

			expect(screen.getByText("Incorrect")).toBeDefined();
		});

		it("shows missed indicator for unselected correct answer", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionId: "opt-1" }}
					onResponseChange={onResponseChange}
					showFeedback
				/>
			);

			expect(screen.getByText("Correct answer")).toBeDefined();
		});

		it("shows explanation when feedback is enabled", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionId: "opt-2" }}
					onResponseChange={onResponseChange}
					showFeedback
				/>
			);

			expect(screen.getByText("Explanation")).toBeDefined();
			expect(screen.getByText(/Paris is the capital and largest city of France/)).toBeDefined();
		});

		it("does not show explanation when feedback is disabled", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionId: "opt-2" }}
					onResponseChange={onResponseChange}
				/>
			);

			expect(screen.queryByText("Explanation")).toBeNull();
		});

		it("hides multi-select hint when showing feedback", () => {
			const exercise = createMultiSelectExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionIds: ["opt-1", "opt-2"] }}
					onResponseChange={onResponseChange}
					showFeedback
				/>
			);

			expect(screen.queryByText(/Select all that apply/)).toBeNull();
		});
	});

	describe("accessibility", () => {
		it("has proper group label for single select", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			const group = screen.getByRole("group");
			expect(group.getAttribute("aria-label")).toBe("Select one option");
		});

		it("has proper group label for multi-select", () => {
			const exercise = createMultiSelectExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			const group = screen.getByRole("group");
			expect(group.getAttribute("aria-label")).toBe("Select all that apply");
		});
	});

	describe("keyboard shortcuts", () => {
		it("shows keyboard shortcut indicators for options", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			const { container } = render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			// Shortcut indicators should be present (hidden on mobile, shown on sm+)
			const shortcuts = container.querySelectorAll('[aria-hidden="true"]');
			// Filter to only shortcut indicators (exclude icons)
			const shortcutIndicators = Array.from(shortcuts).filter((el) =>
				el.textContent?.match(/^[1-9]$/)
			);
			expect(shortcutIndicators.length).toBe(3);
		});

		it("hides keyboard shortcuts when disabled", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			const { container } = render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
					disabled
				/>
			);

			// Shortcut indicators should NOT be present when disabled
			const shortcuts = container.querySelectorAll('[aria-hidden="true"]');
			const shortcutIndicators = Array.from(shortcuts).filter((el) =>
				el.textContent?.match(/^[1-9]$/)
			);
			expect(shortcutIndicators.length).toBe(0);
		});

		it("hides keyboard shortcuts when showing feedback", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			const { container } = render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionId: "opt-2" }}
					onResponseChange={onResponseChange}
					showFeedback
				/>
			);

			// Shortcut indicators should NOT be present when showing feedback
			const shortcuts = container.querySelectorAll('[aria-hidden="true"]');
			const shortcutIndicators = Array.from(shortcuts).filter((el) =>
				el.textContent?.match(/^[1-9]$/)
			);
			expect(shortcutIndicators.length).toBe(0);
		});

		it("selects option when pressing number key", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			// Press "2" to select Paris (opt-2)
			const event = new KeyboardEvent("keydown", {
				key: "2",
				bubbles: true,
			});
			document.dispatchEvent(event);

			expect(onResponseChange).toHaveBeenCalledWith({ selectedOptionId: "opt-2" });
		});

		it("does not respond to keyboard when disabled", () => {
			const exercise = createMockExercise();
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
					disabled
				/>
			);

			// Press "1" key
			const event = new KeyboardEvent("keydown", {
				key: "1",
				bubbles: true,
			});
			document.dispatchEvent(event);

			expect(onResponseChange).not.toHaveBeenCalled();
		});
	});

	describe("edge cases", () => {
		it("handles empty options array", () => {
			const exercise = createMockExercise({
				content: {
					question: "No options here",
					options: [],
				},
			});
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			expect(screen.getByText("No options here")).toBeDefined();
			expect(screen.queryAllByRole("button")).toHaveLength(0);
		});

		it("handles missing question", () => {
			const exercise = createMockExercise({
				content: {
					options: [{ id: "opt-1", text: "Only option" }],
				},
			});
			const onResponseChange = mock(() => {});

			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{}}
					onResponseChange={onResponseChange}
				/>
			);

			expect(screen.getByText("Only option")).toBeDefined();
		});

		it("handles response with single selectedOptionId for multi-select", () => {
			const exercise = createMultiSelectExercise();
			const onResponseChange = mock(() => {});

			// Test backward compatibility - single selectedOptionId should work
			render(
				<MultipleChoiceRenderer
					exercise={exercise}
					response={{ selectedOptionId: "opt-1" }}
					onResponseChange={onResponseChange}
				/>
			);

			// Should show 1 selected
			expect(screen.getByText(/1 selected/)).toBeDefined();
		});
	});
});
