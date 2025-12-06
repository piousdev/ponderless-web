import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WelcomeStep } from "./welcome-step";

afterEach(cleanup);

describe("WelcomeStep", () => {
	const defaultProps = {
		onNext: mock(() => {}),
		onSkip: mock(() => {}),
	};

	it("renders welcome message", () => {
		render(<WelcomeStep {...defaultProps} />);

		// Check for heading
		expect(screen.getByRole("heading", { level: 2 })).toBeDefined();
		expect(screen.getByText(/journey to a sharper mind/)).toBeDefined();
	});

	it("personalizes greeting with user name", () => {
		render(<WelcomeStep {...defaultProps} userName="John Doe" />);

		// Should use first name only
		expect(screen.getByRole("heading", { level: 2 }).textContent).toContain("John");
	});

	it("shows generic greeting without user name", () => {
		render(<WelcomeStep {...defaultProps} />);

		const heading = screen.getByRole("heading", { level: 2 });
		expect(heading.textContent).toBe("Welcome!");
	});

	it("renders all value propositions", () => {
		render(<WelcomeStep {...defaultProps} />);

		expect(screen.getByText("Science-backed exercises")).toBeDefined();
		expect(screen.getByText("Personalized learning")).toBeDefined();
		expect(screen.getByText("Quick daily sessions")).toBeDefined();
		expect(screen.getByText("Track your progress")).toBeDefined();
	});

	it("renders get started button", () => {
		render(<WelcomeStep {...defaultProps} />);

		expect(screen.getByRole("button", { name: "Let's get started" })).toBeDefined();
	});

	it("renders skip button", () => {
		render(<WelcomeStep {...defaultProps} />);

		expect(screen.getByRole("button", { name: "Skip for now" })).toBeDefined();
	});

	it("calls onNext when get started is clicked", async () => {
		const user = userEvent.setup();
		const onNext = mock(() => {});
		render(<WelcomeStep {...defaultProps} onNext={onNext} />);

		await user.click(screen.getByRole("button", { name: "Let's get started" }));

		expect(onNext).toHaveBeenCalledTimes(1);
	});

	it("calls onSkip when skip is clicked", async () => {
		const user = userEvent.setup();
		const onSkip = mock(() => {});
		render(<WelcomeStep {...defaultProps} onSkip={onSkip} />);

		await user.click(screen.getByRole("button", { name: "Skip for now" }));

		expect(onSkip).toHaveBeenCalledTimes(1);
	});

	it("disables buttons when isSubmitting is true", () => {
		render(<WelcomeStep {...defaultProps} isSubmitting />);

		const getStartedButton = screen.getByRole("button", { name: "Setting up..." });
		const skipButton = screen.getByRole("button", { name: "Skip for now" });

		expect(getStartedButton.hasAttribute("disabled")).toBe(true);
		expect(skipButton.hasAttribute("disabled")).toBe(true);
	});

	it("shows loading text when isSubmitting", () => {
		render(<WelcomeStep {...defaultProps} isSubmitting />);

		expect(screen.getByText("Setting up...")).toBeDefined();
	});
});
