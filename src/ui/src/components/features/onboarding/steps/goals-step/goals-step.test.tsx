import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Module } from "@/lib/api";
import { GoalsStep } from "./goals-step";

afterEach(cleanup);

const mockModules: readonly Module[] = [
	{
		id: "module-1",
		name: "Memory",
		slug: "memory",
		description: "Strengthen your recall abilities",
		shortDescription: "Memory exercises",
		icon: "brain",
		color: "#3B82F6",
		pipelinePhase: "generation",
		estimatedDurationMinutes: 5,
		totalExercises: 20,
		displayOrder: 1,
		active: true,
	},
	{
		id: "module-2",
		name: "Focus",
		slug: "focus",
		description: "Improve concentration",
		shortDescription: "Focus exercises",
		icon: "route",
		color: "#10B981",
		pipelinePhase: "execution",
		estimatedDurationMinutes: 5,
		totalExercises: 15,
		displayOrder: 2,
		active: true,
	},
];

describe("GoalsStep", () => {
	const defaultProps = {
		onNext: mock(() => {}),
		onSkip: mock(() => {}),
		modules: mockModules,
	};

	it("renders module selection section", () => {
		render(<GoalsStep {...defaultProps} />);

		expect(screen.getByText("Which skills do you want to develop?")).toBeDefined();
		expect(screen.getByText("Memory")).toBeDefined();
		expect(screen.getByText("Focus")).toBeDefined();
	});

	it("renders outcome goals section", () => {
		render(<GoalsStep {...defaultProps} />);

		expect(screen.getByText("What are you hoping to achieve?")).toBeDefined();
		expect(screen.getByText("Better Decisions")).toBeDefined();
		expect(screen.getByText("Clear Thinking")).toBeDefined();
		expect(screen.getByText("Academic Success")).toBeDefined();
	});

	it("shows loading skeletons when modules are loading", () => {
		const { container } = render(
			<GoalsStep {...defaultProps} modules={undefined} isLoadingModules />
		);

		// Should show skeleton elements - Skeleton uses animate-pulse
		const skeletons = container.querySelectorAll('[class*="animate-pulse"]');
		expect(skeletons.length).toBeGreaterThan(0);
	});

	it("shows message when no modules available", () => {
		render(<GoalsStep {...defaultProps} modules={[]} />);

		expect(screen.getByText(/No modules available/)).toBeDefined();
	});

	it("allows selecting modules", async () => {
		const user = userEvent.setup();
		render(<GoalsStep {...defaultProps} />);

		const memoryButton = screen.getByRole("button", { name: /Memory/ });
		await user.click(memoryButton);

		expect(memoryButton.getAttribute("aria-pressed")).toBe("true");
	});

	it("allows toggling module selection", async () => {
		const user = userEvent.setup();
		render(<GoalsStep {...defaultProps} />);

		const memoryButton = screen.getByRole("button", { name: /Memory/ });

		// Select
		await user.click(memoryButton);
		expect(memoryButton.getAttribute("aria-pressed")).toBe("true");

		// Deselect
		await user.click(memoryButton);
		expect(memoryButton.getAttribute("aria-pressed")).toBe("false");
	});

	it("allows selecting outcome goals", async () => {
		const user = userEvent.setup();
		render(<GoalsStep {...defaultProps} />);

		const decisionsCheckbox = screen.getByRole("checkbox", { name: /Better Decisions/ });
		await user.click(decisionsCheckbox);

		// Radix checkbox uses data-state attribute
		expect(decisionsCheckbox.getAttribute("data-state")).toBe("checked");
	});

	it("calls onNext with selected data when continue is clicked", async () => {
		const user = userEvent.setup();
		const onNext = mock(() => {});
		render(<GoalsStep {...defaultProps} onNext={onNext} />);

		// Select a module
		await user.click(screen.getByRole("button", { name: /Memory/ }));

		// Select an outcome
		await user.click(screen.getByRole("checkbox", { name: /Clear Thinking/ }));

		// Click continue
		await user.click(screen.getByRole("button", { name: "Continue" }));

		expect(onNext).toHaveBeenCalledTimes(1);
		expect(onNext).toHaveBeenCalledWith({
			goals: ["module-1"],
			outcomeGoals: ["brain_fitness"],
		});
	});

	it("calls onSkip when skip button is clicked", async () => {
		const user = userEvent.setup();
		const onSkip = mock(() => {});
		render(<GoalsStep {...defaultProps} onSkip={onSkip} />);

		await user.click(screen.getByRole("button", { name: "Skip for now" }));

		expect(onSkip).toHaveBeenCalledTimes(1);
	});

	it("shows back button when onBack is provided", () => {
		const onBack = mock(() => {});
		render(<GoalsStep {...defaultProps} onBack={onBack} />);

		expect(screen.getByRole("button", { name: /Back/ })).toBeDefined();
	});

	it("calls onBack when back button is clicked", async () => {
		const user = userEvent.setup();
		const onBack = mock(() => {});
		render(<GoalsStep {...defaultProps} onBack={onBack} />);

		await user.click(screen.getByRole("button", { name: /Back/ }));

		expect(onBack).toHaveBeenCalledTimes(1);
	});

	it("hides back button when onBack is not provided", () => {
		render(<GoalsStep {...defaultProps} />);

		expect(screen.queryByRole("button", { name: /Back/ })).toBeNull();
	});

	it("disables buttons when isSubmitting", () => {
		render(<GoalsStep {...defaultProps} onBack={mock(() => {})} isSubmitting />);

		expect(screen.getByRole("button", { name: /Back/ }).hasAttribute("disabled")).toBe(true);
		expect(screen.getByRole("button", { name: "Skip for now" }).hasAttribute("disabled")).toBe(
			true
		);
		expect(screen.getByRole("button", { name: "Saving..." }).hasAttribute("disabled")).toBe(true);
	});

	it("pre-selects modules from existing data", () => {
		render(<GoalsStep {...defaultProps} existingData={{ goals: ["module-1"] }} />);

		const memoryButton = screen.getByRole("button", { name: /Memory/ });
		expect(memoryButton.getAttribute("aria-pressed")).toBe("true");
	});

	it("pre-selects outcomes from existing data", () => {
		render(
			<GoalsStep
				{...defaultProps}
				existingData={{ outcomeGoals: ["improve_focus", "brain_fitness"] }}
			/>
		);

		const decisionsCheckbox = screen.getByRole("checkbox", { name: /Better Decisions/ });
		const thinkingCheckbox = screen.getByRole("checkbox", { name: /Clear Thinking/ });

		// Radix checkbox uses data-state attribute
		expect(decisionsCheckbox.getAttribute("data-state")).toBe("checked");
		expect(thinkingCheckbox.getAttribute("data-state")).toBe("checked");
	});

	it("shows 'Skip and continue' when no selections made", () => {
		render(<GoalsStep {...defaultProps} />);

		expect(screen.getByRole("button", { name: "Skip and continue" })).toBeDefined();
	});

	it("shows 'Continue' when selections are made", async () => {
		const user = userEvent.setup();
		render(<GoalsStep {...defaultProps} />);

		await user.click(screen.getByRole("button", { name: /Memory/ }));

		expect(screen.getByRole("button", { name: "Continue" })).toBeDefined();
	});
});
