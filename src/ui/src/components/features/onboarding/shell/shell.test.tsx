import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { Shell } from "./shell";
import type { OnboardingSection } from "./shell.types";

afterEach(cleanup);

const mockSections: readonly OnboardingSection[] = [
	{
		id: "welcome",
		title: "Welcome",
		questions: [{ id: "greeting" }],
	},
	{
		id: "goals",
		title: "Set your goals",
		questions: [{ id: "select-modules" }, { id: "confirm-goals" }],
	},
	{
		id: "preferences",
		title: "Your preferences",
		questions: [{ id: "time" }, { id: "difficulty" }, { id: "notifications" }],
	},
];

describe("Shell", () => {
	it("renders children", () => {
		render(
			<Shell sections={mockSections} position={{ sectionIndex: 0, questionIndex: 0 }}>
				<div data-testid="content">Question content</div>
			</Shell>
		);
		expect(screen.getByTestId("content")).toBeDefined();
	});

	it("renders progress bar", () => {
		render(
			<Shell sections={mockSections} position={{ sectionIndex: 0, questionIndex: 0 }}>
				Content
			</Shell>
		);
		expect(screen.getByRole("progressbar")).toBeDefined();
	});

	it("calculates progress correctly at start", () => {
		render(
			<Shell sections={mockSections} position={{ sectionIndex: 0, questionIndex: 0 }}>
				Content
			</Shell>
		);
		const progressbar = screen.getByRole("progressbar");
		// 0/6 = 0%
		expect(progressbar.getAttribute("aria-valuenow")).toBe("0");
	});

	it("calculates progress correctly mid-flow", () => {
		// Section 0 has 1 question, section 1 has 2, section 2 has 3 = 6 total
		// At section 1, question 1 = 1 + 1 = 2 completed out of 6 = 33.33%
		render(
			<Shell sections={mockSections} position={{ sectionIndex: 1, questionIndex: 1 }}>
				Content
			</Shell>
		);
		const progressbar = screen.getByRole("progressbar");
		expect(progressbar.getAttribute("aria-valuenow")).toBe("33.33333333333333");
	});

	it("calculates progress correctly at end", () => {
		// At section 2, question 2 = 1 + 2 + 2 = 5 completed out of 6 = 83.33%
		render(
			<Shell sections={mockSections} position={{ sectionIndex: 2, questionIndex: 2 }}>
				Content
			</Shell>
		);
		const progressbar = screen.getByRole("progressbar");
		const value = Number(progressbar.getAttribute("aria-valuenow"));
		expect(value).toBeCloseTo(83.33, 1);
	});
});
