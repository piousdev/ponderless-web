import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import type { ExerciseSession } from "../exercise.types";
import { SessionSummary } from "./session-summary";

afterEach(cleanup);

// ============================================================================
// Test Data Factories
// ============================================================================

function createMockSession(overrides: Partial<ExerciseSession> = {}): ExerciseSession {
	return {
		id: "session-test-123",
		userId: "user-1",
		moduleId: "module-1",
		entryPoint: "daily_assignment",
		status: "completed",
		exerciseCount: 5,
		completedCount: 4,
		currentIndex: 4,
		exerciseIds: ["ex-1", "ex-2", "ex-3", "ex-4", "ex-5"],
		startedAt: "2024-01-15T10:00:00Z",
		completedAt: "2024-01-15T10:30:00Z",
		lastActivityAt: "2024-01-15T10:30:00Z",
		totalDurationSeconds: 1800,
		totalPausedSeconds: 0,
		totalScore: 80,
		totalPointsEarned: 40,
		totalMaxPoints: 50,
		hintsUsedTotal: 2,
		dailyAssignmentId: null,
		module: {
			id: "module-1",
			name: "Test Module",
			slug: "test-module",
		},
		...overrides,
	};
}

// ============================================================================
// Tests
// ============================================================================

describe("SessionSummary", () => {
	describe("rendering", () => {
		it("renders score display", () => {
			const session = createMockSession();

			render(<SessionSummary session={session} />);

			expect(screen.getByText("80%")).toBeDefined();
			expect(screen.getByText("40 / 50 points")).toBeDefined();
		});

		it("renders completed count", () => {
			const session = createMockSession();

			render(<SessionSummary session={session} />);

			expect(screen.getByText("4/5")).toBeDefined();
			expect(screen.getByText("Completed")).toBeDefined();
		});

		it("renders time duration", () => {
			const session = createMockSession({ totalDurationSeconds: 1800 });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("30m")).toBeDefined();
			expect(screen.getByText("Time")).toBeDefined();
		});

		it("renders hints used", () => {
			const session = createMockSession({ hintsUsedTotal: 3 });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("3")).toBeDefined();
			expect(screen.getByText("Hints Used")).toBeDefined();
		});
	});

	describe("skipped exercises", () => {
		it("shows skipped count when exercises were skipped", () => {
			const session = createMockSession({
				exerciseCount: 5,
				completedCount: 3,
			});

			render(<SessionSummary session={session} />);

			expect(screen.getByText("Skipped")).toBeDefined();
			// Find the stat card containing Skipped and verify it has the count
			const skippedLabel = screen.getByText("Skipped");
			const statCard = skippedLabel.closest(".flex.flex-col");
			expect(statCard?.textContent).toContain("2");
		});

		it("shows accuracy when no exercises were skipped", () => {
			const session = createMockSession({
				exerciseCount: 5,
				completedCount: 5,
			});

			render(<SessionSummary session={session} />);

			expect(screen.getByText("Accuracy")).toBeDefined();
			// Find the stat card containing Accuracy
			const accuracyLabel = screen.getByText("Accuracy");
			const statCard = accuracyLabel.closest(".flex.flex-col");
			expect(statCard?.textContent).toContain("80%");
		});
	});

	describe("duration formatting", () => {
		it("formats seconds only", () => {
			const session = createMockSession({ totalDurationSeconds: 45 });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("45s")).toBeDefined();
		});

		it("formats minutes and seconds", () => {
			const session = createMockSession({ totalDurationSeconds: 125 });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("2m 5s")).toBeDefined();
		});

		it("formats minutes only when no remaining seconds", () => {
			const session = createMockSession({ totalDurationSeconds: 120 });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("2m")).toBeDefined();
		});

		it("formats hours and minutes", () => {
			const session = createMockSession({ totalDurationSeconds: 3720 });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("1h 2m")).toBeDefined();
		});

		it("handles null duration", () => {
			const session = createMockSession({ totalDurationSeconds: null });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("0s")).toBeDefined();
		});
	});

	describe("hint pluralization", () => {
		it("shows singular 'hint' for 1 hint", () => {
			const session = createMockSession({ hintsUsedTotal: 1 });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("hint")).toBeDefined();
		});

		it("shows plural 'hints' for multiple hints", () => {
			const session = createMockSession({ hintsUsedTotal: 3 });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("hints")).toBeDefined();
		});

		it("shows plural 'hints' for zero hints", () => {
			const session = createMockSession({ hintsUsedTotal: 0 });

			render(<SessionSummary session={session} />);

			expect(screen.getByText("hints")).toBeDefined();
		});
	});

	describe("score calculation", () => {
		it("calculates percentage from points", () => {
			const session = createMockSession({
				totalPointsEarned: 30,
				totalMaxPoints: 100,
			});

			render(<SessionSummary session={session} />);

			expect(screen.getByText("30%")).toBeDefined();
		});

		it("handles null points earned", () => {
			const session = createMockSession({
				totalPointsEarned: null,
				totalMaxPoints: 100,
			});

			render(<SessionSummary session={session} />);

			expect(screen.getByText("0%")).toBeDefined();
		});

		it("handles zero max points", () => {
			const session = createMockSession({
				totalPointsEarned: 0,
				totalMaxPoints: 0,
			});

			render(<SessionSummary session={session} />);

			expect(screen.getByText("0%")).toBeDefined();
		});

		it("handles null max points", () => {
			const session = createMockSession({
				totalPointsEarned: 50,
				totalMaxPoints: null,
			});

			render(<SessionSummary session={session} />);

			expect(screen.getByText("0%")).toBeDefined();
		});
	});

	describe("custom className", () => {
		it("applies custom className", () => {
			const session = createMockSession();

			const { container } = render(<SessionSummary session={session} className="custom-class" />);

			expect(container.querySelector(".custom-class")).toBeDefined();
		});
	});
});
