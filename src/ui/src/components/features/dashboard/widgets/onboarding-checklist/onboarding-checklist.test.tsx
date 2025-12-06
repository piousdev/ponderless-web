import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { OnboardingData } from "@/lib/api";
import { OnboardingChecklist } from "./onboarding-checklist";

afterEach(cleanup);

describe("OnboardingChecklist", () => {
	const defaultProps = {
		data: null,
		currentStep: 0,
	};

	it("renders all checklist items", () => {
		render(<OnboardingChecklist {...defaultProps} />);

		expect(screen.getByText("Welcome")).toBeDefined();
		expect(screen.getByText("Set your goals")).toBeDefined();
		expect(screen.getByText("Customize preferences")).toBeDefined();
		expect(screen.getByText("Take assessment")).toBeDefined();
	});

	it("shows progress indicator", () => {
		render(<OnboardingChecklist {...defaultProps} />);

		expect(screen.getByText(/0.*of.*4.*steps completed/)).toBeDefined();
		expect(screen.getByRole("progressbar")).toBeDefined();
	});

	it("renders loading state", () => {
		render(<OnboardingChecklist {...defaultProps} loading />);

		// Should not show actual content
		expect(screen.queryByText("Complete your setup")).toBeNull();
	});

	it("marks welcome as completed when past step 0", () => {
		render(<OnboardingChecklist data={null} currentStep={1} />);

		expect(screen.getByText(/1.*of.*4.*steps completed/)).toBeDefined();
	});

	it("marks goals as completed when goals array has items", () => {
		const data: OnboardingData = {
			goals: ["module-1"],
		};

		render(<OnboardingChecklist data={data} currentStep={2} />);

		// Welcome (past step 0) + Goals = 2 completed
		expect(screen.getByText(/2.*of.*4.*steps completed/)).toBeDefined();
	});

	it("marks preferences as completed when preferences are set", () => {
		const data: OnboardingData = {
			goals: ["module-1"],
			availableTime: 10,
			preferredDifficulty: "adaptive",
		};

		render(<OnboardingChecklist data={data} currentStep={3} />);

		// Welcome + Goals + Preferences = 3 completed
		expect(screen.getByText(/3.*of.*4.*steps completed/)).toBeDefined();
	});

	it("marks assessment as completed when assessmentCompletedAt is set", () => {
		const data: OnboardingData = {
			goals: ["module-1"],
			availableTime: 10,
			assessmentCompletedAt: "2024-01-01T00:00:00Z",
		};

		render(<OnboardingChecklist data={data} currentStep={4} />);

		// Welcome + Goals + Preferences + Assessment = 4 completed
		expect(screen.getByText(/4.*of.*4.*steps completed/)).toBeDefined();
	});

	it("marks assessment as completed when skipped", () => {
		const data: OnboardingData = {
			goals: ["module-1"],
			availableTime: 10,
			assessmentSkipped: true,
		};

		render(<OnboardingChecklist data={data} currentStep={4} />);

		expect(screen.getByText(/4.*of.*4.*steps completed/)).toBeDefined();
	});

	it("shows resume button when onResume is provided and not complete", () => {
		const onResume = mock(() => {});
		render(<OnboardingChecklist {...defaultProps} onResume={onResume} />);

		expect(screen.getByRole("button", { name: "Resume setup" })).toBeDefined();
	});

	it("calls onResume when resume button is clicked", async () => {
		const user = userEvent.setup();
		const onResume = mock(() => {});
		render(<OnboardingChecklist {...defaultProps} onResume={onResume} />);

		await user.click(screen.getByRole("button", { name: "Resume setup" }));

		expect(onResume).toHaveBeenCalledTimes(1);
	});

	it("hides resume button when all steps complete", () => {
		const data: OnboardingData = {
			goals: ["module-1"],
			availableTime: 10,
			assessmentCompletedAt: "2024-01-01T00:00:00Z",
		};
		const onResume = mock(() => {});

		render(<OnboardingChecklist data={data} currentStep={4} onResume={onResume} />);

		expect(screen.queryByRole("button", { name: "Resume setup" })).toBeNull();
	});

	it("shows current step indicator", () => {
		render(<OnboardingChecklist data={null} currentStep={1} />);

		// The current step should have "current step" in screen reader text
		expect(screen.getByText("(current step)")).toBeDefined();
	});

	it("applies custom className", () => {
		const { container } = render(
			<OnboardingChecklist {...defaultProps} className="custom-class" />
		);

		expect(container.querySelector(".custom-class")).toBeDefined();
	});

	it("has accessible list structure", () => {
		render(<OnboardingChecklist {...defaultProps} />);

		expect(screen.getByRole("list", { name: "Onboarding checklist" })).toBeDefined();
		expect(screen.getAllByRole("listitem")).toHaveLength(4);
	});
});
