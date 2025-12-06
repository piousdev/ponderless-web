import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import type { Exercise, ExerciseRendererProps } from "../exercise.types";
import { ExerciseRenderer, getExerciseRenderer, rendererRegistry } from "./exercise-renderer";

afterEach(cleanup);

// ============================================================================
// Test Data Factories
// ============================================================================

function createMockExercise(
	type: Exercise["exerciseType"],
	overrides: Partial<Exercise> = {}
): Exercise {
	return {
		id: "ex-test-123",
		title: "Test Exercise",
		instructions: "Complete this exercise",
		exerciseType: type,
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
		...overrides,
	};
}

function createMockRendererProps(
	exercise: Exercise,
	overrides: Partial<ExerciseRendererProps> = {}
): ExerciseRendererProps {
	return {
		exercise,
		response: {},
		onResponseChange: mock(() => {}),
		disabled: false,
		showFeedback: false,
		...overrides,
	};
}

// ============================================================================
// Tests
// ============================================================================

describe("getExerciseRenderer", () => {
	it("returns correct renderer for multiple_choice", () => {
		const Renderer = getExerciseRenderer("multiple_choice");
		expect(Renderer).toBeDefined();
		expect(Renderer.name).toBe("MultipleChoiceRenderer");
	});

	it("returns correct renderer for open_ended", () => {
		const Renderer = getExerciseRenderer("open_ended");
		expect(Renderer).toBeDefined();
		expect(Renderer.name).toBe("OpenEndedRenderer");
	});

	it("returns correct renderer for scenario", () => {
		const Renderer = getExerciseRenderer("scenario");
		expect(Renderer).toBeDefined();
		expect(Renderer.name).toBe("ScenarioRenderer");
	});

	it("returns correct renderer for ranking", () => {
		const Renderer = getExerciseRenderer("ranking");
		expect(Renderer).toBeDefined();
		expect(Renderer.name).toBe("RankingRenderer");
	});

	it("returns correct renderer for matching", () => {
		const Renderer = getExerciseRenderer("matching");
		expect(Renderer).toBeDefined();
		expect(Renderer.name).toBe("MatchingRenderer");
	});

	it("returns correct renderer for reflection", () => {
		const Renderer = getExerciseRenderer("reflection");
		expect(Renderer).toBeDefined();
		expect(Renderer.name).toBe("ReflectionRenderer");
	});

	it("returns correct renderer for timed_decision", () => {
		const Renderer = getExerciseRenderer("timed_decision");
		expect(Renderer).toBeDefined();
		expect(Renderer.name).toBe("TimedDecisionRenderer");
	});
});

describe("rendererRegistry", () => {
	it("contains all exercise types", () => {
		const expectedTypes = [
			"multiple_choice",
			"open_ended",
			"scenario",
			"ranking",
			"matching",
			"reflection",
			"timed_decision",
		];

		for (const type of expectedTypes) {
			expect(rendererRegistry[type as keyof typeof rendererRegistry]).toBeDefined();
		}
	});
});

describe("ExerciseRenderer", () => {
	it("renders multiple choice exercise", () => {
		const exercise = createMockExercise("multiple_choice");
		const props = createMockRendererProps(exercise);

		render(<ExerciseRenderer {...props} />);

		// Should render the question
		expect(screen.getByText("What is the answer?")).toBeDefined();
		// Should render options
		expect(screen.getByText("Option 1")).toBeDefined();
		expect(screen.getByText("Option 2")).toBeDefined();
	});

	it("renders open ended exercise", () => {
		const exercise = createMockExercise("open_ended", {
			content: {
				prompt: "Explain your thinking",
				minWords: 50,
			},
		});
		const props = createMockRendererProps(exercise);

		render(<ExerciseRenderer {...props} />);

		// Should render the prompt
		expect(screen.getByText("Explain your thinking")).toBeDefined();
	});

	it("renders scenario exercise", () => {
		const exercise = createMockExercise("scenario", {
			content: {
				scenario: "You are in a meeting...",
				question: "What would you do?",
			},
		});
		const props = createMockRendererProps(exercise);

		render(<ExerciseRenderer {...props} />);

		// Should render the scenario
		expect(screen.getByText("You are in a meeting...")).toBeDefined();
	});

	it("renders reflection exercise", () => {
		const exercise = createMockExercise("reflection", {
			content: {
				prompt: "Reflect on your experience",
			},
		});
		const props = createMockRendererProps(exercise);

		render(<ExerciseRenderer {...props} />);

		// Should render the prompt
		expect(screen.getByText("Reflect on your experience")).toBeDefined();
	});

	it("renders ranking exercise", () => {
		const exercise = createMockExercise("ranking", {
			content: {
				items: [
					{ id: "item-1", text: "First item" },
					{ id: "item-2", text: "Second item" },
				],
			},
		});
		const props = createMockRendererProps(exercise);

		render(<ExerciseRenderer {...props} />);

		// Should render items
		expect(screen.getByText("First item")).toBeDefined();
		expect(screen.getByText("Second item")).toBeDefined();
	});

	it("renders matching exercise", () => {
		const exercise = createMockExercise("matching", {
			content: {
				pairs: [
					{ left: "Term A", right: "Definition A" },
					{ left: "Term B", right: "Definition B" },
				],
			},
		});
		const props = createMockRendererProps(exercise);

		render(<ExerciseRenderer {...props} />);

		// Should render pairs
		expect(screen.getByText("Term A")).toBeDefined();
		expect(screen.getByText("Term B")).toBeDefined();
	});

	it("renders timed decision exercise", () => {
		const exercise = createMockExercise("timed_decision", {
			content: {
				scenario: "Quick! Make a decision",
				timeLimitSeconds: 30,
				options: [
					{ id: "opt-1", text: "Option A" },
					{ id: "opt-2", text: "Option B" },
				],
			},
		});
		const props = createMockRendererProps(exercise);

		render(<ExerciseRenderer {...props} />);

		// Should render scenario
		expect(screen.getByText("Quick! Make a decision")).toBeDefined();
	});

	it("renders error for unknown exercise type", () => {
		const exercise = createMockExercise("multiple_choice");
		// Force an unknown type
		(exercise as { exerciseType: string }).exerciseType = "unknown_type";
		const props = createMockRendererProps(exercise);

		render(<ExerciseRenderer {...props} />);

		// Should show error message
		expect(screen.getByText(/Unknown exercise type/)).toBeDefined();
	});

	it("passes disabled prop to renderer", () => {
		const exercise = createMockExercise("multiple_choice");
		const props = createMockRendererProps(exercise, { disabled: true });

		render(<ExerciseRenderer {...props} />);

		// Options should be disabled
		const buttons = screen.getAllByRole("button");
		for (const button of buttons) {
			expect((button as HTMLButtonElement).disabled).toBe(true);
		}
	});
});
