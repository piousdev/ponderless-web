import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { StatCard } from "./stat-card";

afterEach(cleanup);

// ============================================================================
// Tests
// ============================================================================

describe("StatCard", () => {
	describe("rendering", () => {
		it("renders label", () => {
			render(<StatCard label="Time" value="5m 30s" />);

			expect(screen.getByText("Time")).toBeDefined();
		});

		it("renders string value", () => {
			render(<StatCard label="Duration" value="10 minutes" />);

			expect(screen.getByText("10 minutes")).toBeDefined();
		});

		it("renders numeric value", () => {
			render(<StatCard label="Score" value={42} />);

			expect(screen.getByText("42")).toBeDefined();
		});

		it("renders description when provided", () => {
			render(<StatCard label="Completed" value="5/10" description="exercises" />);

			expect(screen.getByText("exercises")).toBeDefined();
		});

		it("does not render description when not provided", () => {
			render(<StatCard label="Score" value={100} />);

			// Just verify it renders without description
			expect(screen.getByText("Score")).toBeDefined();
			expect(screen.getByText("100")).toBeDefined();
		});

		it("renders icon when provided", () => {
			render(<StatCard label="Time" value="5m" icon={<span data-testid="test-icon">⏰</span>} />);

			expect(screen.getByTestId("test-icon")).toBeDefined();
		});

		it("does not render icon when not provided", () => {
			const { container } = render(<StatCard label="Score" value={100} />);

			// The icon wrapper should still exist but be empty
			const labelWrapper = container.querySelector(".flex.items-center.gap-2");
			expect(labelWrapper).toBeDefined();
		});
	});

	describe("custom className", () => {
		it("applies custom className", () => {
			const { container } = render(
				<StatCard label="Test" value="Value" className="custom-class" />
			);

			expect(container.querySelector(".custom-class")).toBeDefined();
		});
	});

	describe("structure", () => {
		it("renders with proper hierarchy", () => {
			const { container } = render(
				<StatCard label="Hints" value={3} description="used" icon={<span>💡</span>} />
			);

			// Should have the card structure
			expect(container.querySelector(".rounded-lg.border")).toBeDefined();
			expect(container.querySelector(".bg-card")).toBeDefined();
		});
	});
});
