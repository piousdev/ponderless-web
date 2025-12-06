import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AssessmentStep } from "./assessment-step";

afterEach(cleanup);

describe("AssessmentStep", () => {
	const defaultProps = {
		onNext: mock(() => {}),
		onSkip: mock(() => {}),
	};

	it("renders assessment offer card", () => {
		render(<AssessmentStep {...defaultProps} />);

		expect(screen.getByText("One last step (optional)")).toBeDefined();
		expect(
			screen.getByText("Take a quick assessment to personalize your training experience")
		).toBeDefined();
	});

	it("shows assessment duration", () => {
		render(<AssessmentStep {...defaultProps} />);

		expect(screen.getByText(/Takes about 5 minutes/)).toBeDefined();
	});

	it("renders assessment benefits", () => {
		render(<AssessmentStep {...defaultProps} />);

		expect(screen.getByText("Personalized content")).toBeDefined();
		expect(screen.getByText("Track real progress")).toBeDefined();
		expect(screen.getByText("Targeted training")).toBeDefined();
	});

	it("renders start assessment button", () => {
		render(<AssessmentStep {...defaultProps} />);

		expect(screen.getByRole("button", { name: "Start assessment" })).toBeDefined();
	});

	it("renders skip button", () => {
		render(<AssessmentStep {...defaultProps} />);

		expect(screen.getByRole("button", { name: /Skip for now/ })).toBeDefined();
	});

	it("calls onStartAssessment when start button is clicked", async () => {
		const user = userEvent.setup();
		const onStartAssessment = mock(() => {});
		render(<AssessmentStep {...defaultProps} onStartAssessment={onStartAssessment} />);

		await user.click(screen.getByRole("button", { name: "Start assessment" }));

		expect(onStartAssessment).toHaveBeenCalledTimes(1);
	});

	it("shows starting state after clicking start", async () => {
		const user = userEvent.setup();
		render(<AssessmentStep {...defaultProps} />);

		await user.click(screen.getByRole("button", { name: "Start assessment" }));

		expect(screen.getByRole("button", { name: "Starting..." })).toBeDefined();
	});

	it("calls onSkip when skip is clicked", async () => {
		const user = userEvent.setup();
		const onSkip = mock(() => {});
		render(<AssessmentStep {...defaultProps} onSkip={onSkip} />);

		await user.click(screen.getByRole("button", { name: /Skip for now/ }));

		expect(onSkip).toHaveBeenCalledTimes(1);
	});

	it("shows back button when onBack is provided", () => {
		const onBack = mock(() => {});
		render(<AssessmentStep {...defaultProps} onBack={onBack} />);

		expect(screen.getByRole("button", { name: /Back/ })).toBeDefined();
	});

	it("calls onBack when back button is clicked", async () => {
		const user = userEvent.setup();
		const onBack = mock(() => {});
		render(<AssessmentStep {...defaultProps} onBack={onBack} />);

		await user.click(screen.getByRole("button", { name: /Back/ }));

		expect(onBack).toHaveBeenCalledTimes(1);
	});

	it("hides back button when onBack is not provided", () => {
		render(<AssessmentStep {...defaultProps} />);

		expect(screen.queryByRole("button", { name: /Back/ })).toBeNull();
	});

	it("disables buttons when isSubmitting", () => {
		render(<AssessmentStep {...defaultProps} onBack={mock(() => {})} isSubmitting />);

		expect(screen.getByRole("button", { name: /Back/ }).hasAttribute("disabled")).toBe(true);
		expect(screen.getByRole("button", { name: /Skip for now/ }).hasAttribute("disabled")).toBe(
			true
		);
		expect(screen.getByRole("button", { name: "Start assessment" }).hasAttribute("disabled")).toBe(
			true
		);
	});

	describe("when assessment is already completed", () => {
		it("shows completion message", () => {
			render(
				<AssessmentStep
					{...defaultProps}
					existingData={{ assessmentCompletedAt: "2024-01-01T00:00:00Z" }}
				/>
			);

			expect(screen.getByText("Assessment completed!")).toBeDefined();
			expect(screen.getByText("Your personalized training plan is ready.")).toBeDefined();
		});

		it("shows complete setup button instead of start", () => {
			render(
				<AssessmentStep
					{...defaultProps}
					existingData={{ assessmentCompletedAt: "2024-01-01T00:00:00Z" }}
				/>
			);

			expect(screen.queryByRole("button", { name: "Start assessment" })).toBeNull();
			expect(screen.getByRole("button", { name: "Complete setup" })).toBeDefined();
		});

		it("calls onNext when complete setup is clicked", async () => {
			const user = userEvent.setup();
			const onNext = mock(() => {});
			render(
				<AssessmentStep
					{...defaultProps}
					onNext={onNext}
					existingData={{ assessmentCompletedAt: "2024-01-01T00:00:00Z" }}
				/>
			);

			await user.click(screen.getByRole("button", { name: "Complete setup" }));

			expect(onNext).toHaveBeenCalledTimes(1);
			expect(onNext).toHaveBeenCalledWith({});
		});
	});

	describe("when assessment was previously skipped", () => {
		it("shows option to take assessment", () => {
			render(<AssessmentStep {...defaultProps} existingData={{ assessmentSkipped: true }} />);

			expect(screen.getByText("Take the assessment?")).toBeDefined();
			expect(screen.getByText(/You previously skipped the assessment/)).toBeDefined();
		});

		it("shows take assessment and skip again buttons", () => {
			render(<AssessmentStep {...defaultProps} existingData={{ assessmentSkipped: true }} />);

			expect(screen.getByRole("button", { name: "Take assessment" })).toBeDefined();
			expect(screen.getByRole("button", { name: "Skip again" })).toBeDefined();
		});

		it("calls onNext with empty data when skip again is clicked", async () => {
			const user = userEvent.setup();
			const onNext = mock(() => {});
			render(
				<AssessmentStep
					{...defaultProps}
					onNext={onNext}
					existingData={{ assessmentSkipped: true }}
				/>
			);

			await user.click(screen.getByRole("button", { name: "Skip again" }));

			expect(onNext).toHaveBeenCalledTimes(1);
			expect(onNext).toHaveBeenCalledWith({});
		});
	});
});
