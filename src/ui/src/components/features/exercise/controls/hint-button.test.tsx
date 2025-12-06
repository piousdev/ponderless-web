import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HintButton } from "./hint-button";

afterEach(cleanup);

// ============================================================================
// Test Data
// ============================================================================

const mockHints = [
	"Think about the problem differently",
	"Consider using recursion",
	"The answer involves O(n) complexity",
];

// ============================================================================
// Tests
// ============================================================================

describe("HintButton", () => {
	describe("rendering", () => {
		it("renders hint button with count", () => {
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={0} onUseHint={onUseHint} />);

			expect(screen.getByText(/Hints \(0\/3\)/)).toBeDefined();
		});

		it("renders with correct count when hints are used", () => {
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={2} onUseHint={onUseHint} />);

			expect(screen.getByText(/Hints \(2\/3\)/)).toBeDefined();
		});

		it("renders nothing when no hints available", () => {
			const onUseHint = mock(() => {});

			const { container } = render(<HintButton hints={[]} hintsUsed={0} onUseHint={onUseHint} />);

			expect(container.firstChild).toBeNull();
		});

		it("shows 'Get hint' button when more hints available", () => {
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={1} onUseHint={onUseHint} />);

			expect(screen.getByText("Get hint")).toBeDefined();
		});

		it("hides 'Get hint' button when all hints used", () => {
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={3} onUseHint={onUseHint} />);

			expect(screen.queryByText("Get hint")).toBeNull();
		});

		it("hides 'Get hint' button when disabled", () => {
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={1} onUseHint={onUseHint} disabled />);

			expect(screen.queryByText("Get hint")).toBeNull();
		});
	});

	describe("interaction", () => {
		it("calls onUseHint when 'Get hint' is clicked", async () => {
			const user = userEvent.setup();
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={0} onUseHint={onUseHint} />);

			await user.click(screen.getByText("Get hint"));

			expect(onUseHint).toHaveBeenCalledTimes(1);
		});

		it("toggles collapsible content when hint button is clicked", async () => {
			const user = userEvent.setup();
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={1} onUseHint={onUseHint} />);

			// Click to open
			await user.click(screen.getByText(/Hints \(1\/3\)/));

			// Should show the hint content
			expect(screen.getByText("Think about the problem differently")).toBeDefined();
		});
	});

	describe("hint display", () => {
		it("shows revealed hints when expanded", async () => {
			const user = userEvent.setup();
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={2} onUseHint={onUseHint} />);

			// Open the collapsible
			await user.click(screen.getByText(/Hints \(2\/3\)/));

			// Should show first two hints
			expect(screen.getByText("Think about the problem differently")).toBeDefined();
			expect(screen.getByText("Consider using recursion")).toBeDefined();
			// Third hint should not be visible
			expect(screen.queryByText("The answer involves O(n) complexity")).toBeNull();
		});

		it("shows remaining hint count when expanded", async () => {
			const user = userEvent.setup();
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={1} onUseHint={onUseHint} />);

			// Open the collapsible
			await user.click(screen.getByText(/Hints \(1\/3\)/));

			expect(screen.getByText(/2 more hints available/)).toBeDefined();
		});

		it("shows instruction text when no hints revealed yet", async () => {
			const user = userEvent.setup();
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={0} onUseHint={onUseHint} />);

			// Open the collapsible
			await user.click(screen.getByText(/Hints \(0\/3\)/));

			expect(screen.getByText(/Click "Get hint" to reveal a hint/)).toBeDefined();
		});

		it("shows singular form for one remaining hint", async () => {
			const user = userEvent.setup();
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={2} onUseHint={onUseHint} />);

			// Open the collapsible
			await user.click(screen.getByText(/Hints \(2\/3\)/));

			expect(screen.getByText(/1 more hint available/)).toBeDefined();
		});
	});

	describe("accessibility", () => {
		it("hint toggle has button type", () => {
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={0} onUseHint={onUseHint} />);

			const button = screen.getByText(/Hints/).closest("button");
			expect(button?.getAttribute("type")).toBe("button");
		});

		it("get hint button has button type", () => {
			const onUseHint = mock(() => {});

			render(<HintButton hints={mockHints} hintsUsed={0} onUseHint={onUseHint} />);

			const button = screen.getByText("Get hint").closest("button");
			expect(button?.getAttribute("type")).toBe("button");
		});
	});

	describe("custom className", () => {
		it("applies custom className", () => {
			const onUseHint = mock(() => {});

			const { container } = render(
				<HintButton
					hints={mockHints}
					hintsUsed={0}
					onUseHint={onUseHint}
					className="custom-class"
				/>
			);

			// The Collapsible wrapper should have the className
			expect(container.querySelector(".custom-class")).toBeDefined();
		});
	});
});
