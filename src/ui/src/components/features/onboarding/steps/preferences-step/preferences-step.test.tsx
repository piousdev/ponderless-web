import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PreferencesStep } from "./preferences-step";

afterEach(cleanup);

describe("PreferencesStep", () => {
	const defaultProps = {
		onNext: mock(() => {}),
		onSkip: mock(() => {}),
	};

	it("renders all preference sections", () => {
		render(<PreferencesStep {...defaultProps} />);

		expect(screen.getByText("Daily time commitment")).toBeDefined();
		expect(screen.getByText("Preferred difficulty")).toBeDefined();
		expect(screen.getByText("Learning style")).toBeDefined();
		expect(screen.getByText("Learning pace")).toBeDefined();
	});

	it("renders time slider with default value", () => {
		render(<PreferencesStep {...defaultProps} />);

		expect(screen.getByText("10 minutes per day")).toBeDefined();
	});

	it("renders difficulty options", () => {
		render(<PreferencesStep {...defaultProps} />);

		expect(screen.getByText("Easy")).toBeDefined();
		expect(screen.getByText("Medium")).toBeDefined();
		expect(screen.getByText("Hard")).toBeDefined();
		expect(screen.getByText("Adaptive")).toBeDefined();
	});

	it("renders learning style options", () => {
		render(<PreferencesStep {...defaultProps} />);

		expect(screen.getByText("Visual")).toBeDefined();
		expect(screen.getByText("Text-based")).toBeDefined();
		expect(screen.getByText("Mixed")).toBeDefined();
	});

	it("renders learning pace options", () => {
		render(<PreferencesStep {...defaultProps} />);

		expect(screen.getByText("Self-paced")).toBeDefined();
		expect(screen.getByText("Scheduled")).toBeDefined();
	});

	it("allows selecting difficulty", async () => {
		const user = userEvent.setup();
		render(<PreferencesStep {...defaultProps} />);

		const easyRadio = screen.getByRole("radio", { name: /Easy/i });
		await user.click(easyRadio);

		// Radix RadioGroup uses data-state attribute
		expect(easyRadio.getAttribute("data-state")).toBe("checked");
	});

	it("allows selecting learning style", async () => {
		const user = userEvent.setup();
		render(<PreferencesStep {...defaultProps} />);

		const visualLabel = screen.getByText("Visual").closest("label");
		if (!visualLabel) throw new Error("Visual label not found");
		await user.click(visualLabel);

		// The radio is hidden but the label triggers selection
		// Radix RadioGroup uses data-state attribute
		const visualRadio = screen.getByRole("radio", { name: /Visual/i, hidden: true });
		expect(visualRadio.getAttribute("data-state")).toBe("checked");
	});

	it("calls onNext with preferences when continue is clicked", async () => {
		const user = userEvent.setup();
		const onNext = mock(() => {});
		render(<PreferencesStep {...defaultProps} onNext={onNext} />);

		// Select specific options
		await user.click(screen.getByRole("radio", { name: /Medium/i }));

		// Click continue
		await user.click(screen.getByRole("button", { name: "Continue" }));

		expect(onNext).toHaveBeenCalledTimes(1);
		expect(onNext).toHaveBeenCalledWith({
			preferredDifficulty: "medium",
			availableTime: 10, // Default
			learningStyle: "mixed", // Default
			learningPace: "self_paced", // Default
		});
	});

	it("calls onSkip when skip button is clicked", async () => {
		const user = userEvent.setup();
		const onSkip = mock(() => {});
		render(<PreferencesStep {...defaultProps} onSkip={onSkip} />);

		await user.click(screen.getByRole("button", { name: "Skip for now" }));

		expect(onSkip).toHaveBeenCalledTimes(1);
	});

	it("shows back button when onBack is provided", () => {
		const onBack = mock(() => {});
		render(<PreferencesStep {...defaultProps} onBack={onBack} />);

		expect(screen.getByRole("button", { name: /Back/ })).toBeDefined();
	});

	it("calls onBack when back button is clicked", async () => {
		const user = userEvent.setup();
		const onBack = mock(() => {});
		render(<PreferencesStep {...defaultProps} onBack={onBack} />);

		await user.click(screen.getByRole("button", { name: /Back/ }));

		expect(onBack).toHaveBeenCalledTimes(1);
	});

	it("disables buttons when isSubmitting", () => {
		render(<PreferencesStep {...defaultProps} onBack={mock(() => {})} isSubmitting />);

		expect(screen.getByRole("button", { name: /Back/ }).hasAttribute("disabled")).toBe(true);
		expect(screen.getByRole("button", { name: "Skip for now" }).hasAttribute("disabled")).toBe(
			true
		);
		expect(screen.getByRole("button", { name: "Saving..." }).hasAttribute("disabled")).toBe(true);
	});

	it("pre-selects values from existing data", () => {
		render(
			<PreferencesStep
				{...defaultProps}
				existingData={{
					availableTime: 15,
					preferredDifficulty: "hard",
					learningStyle: "visual",
					learningPace: "scheduled",
				}}
			/>
		);

		expect(screen.getByText("15 minutes per day")).toBeDefined();
		// Radix RadioGroup uses data-state attribute
		expect(screen.getByRole("radio", { name: /Hard/i }).getAttribute("data-state")).toBe("checked");
		expect(
			screen.getByRole("radio", { name: /Visual/i, hidden: true }).getAttribute("data-state")
		).toBe("checked");
		expect(screen.getByRole("radio", { name: /Scheduled/i }).getAttribute("data-state")).toBe(
			"checked"
		);
	});

	it("shows adaptive as default difficulty", () => {
		render(<PreferencesStep {...defaultProps} />);

		// Radix RadioGroup uses data-state attribute
		const adaptiveRadio = screen.getByRole("radio", { name: /Adaptive/i });
		expect(adaptiveRadio.getAttribute("data-state")).toBe("checked");
	});
});
