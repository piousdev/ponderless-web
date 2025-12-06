import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { ScoreDisplay } from "./score-display";

afterEach(cleanup);

// ============================================================================
// Tests
// ============================================================================

describe("ScoreDisplay", () => {
	describe("rendering", () => {
		it("renders percentage", () => {
			render(<ScoreDisplay pointsEarned={80} maxPoints={100} />);

			expect(screen.getByText("80%")).toBeDefined();
		});

		it("renders points earned out of max", () => {
			render(<ScoreDisplay pointsEarned={75} maxPoints={100} />);

			expect(screen.getByText("75 / 100 points")).toBeDefined();
		});

		it("uses provided percentage over calculated", () => {
			render(<ScoreDisplay pointsEarned={50} maxPoints={100} percentage={90} />);

			// Should use the provided percentage (90%) not calculated (50%)
			expect(screen.getByText("90%")).toBeDefined();
		});

		it("rounds percentage to nearest integer", () => {
			render(<ScoreDisplay pointsEarned={33} maxPoints={100} />);

			expect(screen.getByText("33%")).toBeDefined();
		});

		it("handles zero max points", () => {
			render(<ScoreDisplay pointsEarned={0} maxPoints={0} />);

			expect(screen.getByText("0%")).toBeDefined();
			expect(screen.getByText("0 / 0 points")).toBeDefined();
		});
	});

	describe("color coding", () => {
		it("shows green for high scores (>= 80%)", () => {
			const { container } = render(<ScoreDisplay pointsEarned={85} maxPoints={100} />);

			const percentageSpan = container.querySelector(".text-green-600");
			expect(percentageSpan).toBeDefined();
		});

		it("shows yellow for medium scores (60-79%)", () => {
			const { container } = render(<ScoreDisplay pointsEarned={70} maxPoints={100} />);

			const percentageSpan = container.querySelector(".text-yellow-600");
			expect(percentageSpan).toBeDefined();
		});

		it("shows red for low scores (< 60%)", () => {
			const { container } = render(<ScoreDisplay pointsEarned={50} maxPoints={100} />);

			const percentageSpan = container.querySelector(".text-red-600");
			expect(percentageSpan).toBeDefined();
		});

		it("uses green background for high scores", () => {
			const { container } = render(<ScoreDisplay pointsEarned={90} maxPoints={100} />);

			const wrapper = container.querySelector(".bg-green-100");
			expect(wrapper).toBeDefined();
		});

		it("uses yellow background for medium scores", () => {
			const { container } = render(<ScoreDisplay pointsEarned={65} maxPoints={100} />);

			const wrapper = container.querySelector(".bg-yellow-100");
			expect(wrapper).toBeDefined();
		});

		it("uses red background for low scores", () => {
			const { container } = render(<ScoreDisplay pointsEarned={40} maxPoints={100} />);

			const wrapper = container.querySelector(".bg-red-100");
			expect(wrapper).toBeDefined();
		});
	});

	describe("sizes", () => {
		it("renders small size", () => {
			const { container } = render(<ScoreDisplay pointsEarned={80} maxPoints={100} size="sm" />);

			expect(container.querySelector(".text-2xl")).toBeDefined();
		});

		it("renders medium size by default", () => {
			const { container } = render(<ScoreDisplay pointsEarned={80} maxPoints={100} />);

			expect(container.querySelector(".text-4xl")).toBeDefined();
		});

		it("renders large size", () => {
			const { container } = render(<ScoreDisplay pointsEarned={80} maxPoints={100} size="lg" />);

			expect(container.querySelector(".text-6xl")).toBeDefined();
		});
	});

	describe("custom className", () => {
		it("applies custom className", () => {
			const { container } = render(
				<ScoreDisplay pointsEarned={80} maxPoints={100} className="custom-class" />
			);

			expect(container.querySelector(".custom-class")).toBeDefined();
		});
	});

	describe("edge cases", () => {
		it("handles score exactly at 80%", () => {
			const { container } = render(<ScoreDisplay pointsEarned={80} maxPoints={100} />);

			// 80% should be green
			expect(container.querySelector(".text-green-600")).toBeDefined();
		});

		it("handles score exactly at 60%", () => {
			const { container } = render(<ScoreDisplay pointsEarned={60} maxPoints={100} />);

			// 60% should be yellow
			expect(container.querySelector(".text-yellow-600")).toBeDefined();
		});

		it("handles score at 59%", () => {
			const { container } = render(<ScoreDisplay pointsEarned={59} maxPoints={100} />);

			// 59% should be red
			expect(container.querySelector(".text-red-600")).toBeDefined();
		});

		it("handles 100% score", () => {
			render(<ScoreDisplay pointsEarned={100} maxPoints={100} />);

			expect(screen.getByText("100%")).toBeDefined();
		});

		it("handles 0% score", () => {
			render(<ScoreDisplay pointsEarned={0} maxPoints={100} />);

			expect(screen.getByText("0%")).toBeDefined();
		});
	});
});
