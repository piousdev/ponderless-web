import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExerciseTimer } from "./exercise-timer";

afterEach(cleanup);

// ============================================================================
// Tests
// ============================================================================

describe("ExerciseTimer", () => {
	describe("rendering", () => {
		it("displays formatted time in countdown mode", () => {
			render(<ExerciseTimer timeLimit={90} countdown />);

			// 90 seconds = 1:30
			expect(screen.getByText("1:30")).toBeDefined();
		});

		it("displays formatted time in count-up mode", () => {
			render(<ExerciseTimer timeLimit={300} timeElapsed={45} countdown={false} />);

			// 45 seconds = 0:45
			expect(screen.getByText("0:45")).toBeDefined();
		});

		it("formats hours correctly for long durations", () => {
			render(<ExerciseTimer timeLimit={3665} countdown />);

			// 3665 seconds = 1:01:05
			expect(screen.getByText("1:01:05")).toBeDefined();
		});

		it("shows pause button when showPauseControl is true", () => {
			const onPauseToggle = mock(() => {});

			render(<ExerciseTimer timeLimit={60} showPauseControl onPauseToggle={onPauseToggle} />);

			expect(screen.getByRole("button", { name: /Pause timer/i })).toBeDefined();
		});

		it("hides pause button when showPauseControl is false", () => {
			const onPauseToggle = mock(() => {});

			render(
				<ExerciseTimer timeLimit={60} showPauseControl={false} onPauseToggle={onPauseToggle} />
			);

			expect(screen.queryByRole("button", { name: /timer/i })).toBeNull();
		});

		it("shows resume button when paused", () => {
			const onPauseToggle = mock(() => {});

			render(
				<ExerciseTimer timeLimit={60} isPaused showPauseControl onPauseToggle={onPauseToggle} />
			);

			expect(screen.getByRole("button", { name: /Resume timer/i })).toBeDefined();
		});

		it("hides pause button when onPauseToggle not provided", () => {
			render(<ExerciseTimer timeLimit={60} showPauseControl />);

			expect(screen.queryByRole("button")).toBeNull();
		});
	});

	describe("countdown mode display", () => {
		it("shows remaining time from time limit", () => {
			render(<ExerciseTimer timeLimit={60} countdown />);

			// Initial: 60 seconds = 1:00
			expect(screen.getByText("1:00")).toBeDefined();
		});

		it("shows remaining time accounting for elapsed time", () => {
			render(<ExerciseTimer timeLimit={60} countdown timeElapsed={30} />);

			// 60 - 30 = 30 seconds = 0:30
			expect(screen.getByText("0:30")).toBeDefined();
		});

		it("shows zero when elapsed exceeds limit", () => {
			render(<ExerciseTimer timeLimit={60} countdown timeElapsed={100} />);

			// Should show 0:00, not negative
			expect(screen.getByText("0:00")).toBeDefined();
		});
	});

	describe("count-up mode display", () => {
		it("shows elapsed time", () => {
			render(<ExerciseTimer timeLimit={300} countdown={false} timeElapsed={45} />);

			// 45 seconds = 0:45
			expect(screen.getByText("0:45")).toBeDefined();
		});

		it("starts at zero by default", () => {
			render(<ExerciseTimer timeLimit={300} countdown={false} />);

			expect(screen.getByText("0:00")).toBeDefined();
		});
	});

	describe("pause functionality", () => {
		it("calls onPauseToggle when pause button is clicked", async () => {
			const user = userEvent.setup();
			const onPauseToggle = mock(() => {});

			render(<ExerciseTimer timeLimit={60} showPauseControl onPauseToggle={onPauseToggle} />);

			await user.click(screen.getByRole("button", { name: /Pause timer/i }));

			expect(onPauseToggle).toHaveBeenCalledTimes(1);
		});

		it("calls onPauseToggle when resume button is clicked", async () => {
			const user = userEvent.setup();
			const onPauseToggle = mock(() => {});

			render(
				<ExerciseTimer timeLimit={60} showPauseControl onPauseToggle={onPauseToggle} isPaused />
			);

			await user.click(screen.getByRole("button", { name: /Resume timer/i }));

			expect(onPauseToggle).toHaveBeenCalledTimes(1);
		});
	});

	describe("urgency levels", () => {
		it("shows normal state above 30 seconds", () => {
			const { container } = render(<ExerciseTimer timeLimit={60} countdown />);

			// Should not have warning or critical classes on the time display
			const timeSpan = container.querySelector(".font-mono");
			expect(timeSpan?.classList.contains("text-yellow-500")).toBe(false);
			expect(timeSpan?.classList.contains("text-red-500")).toBe(false);
		});

		it("shows warning state at 30 seconds", () => {
			const { container } = render(<ExerciseTimer timeLimit={30} countdown />);

			// Should have warning styling (yellow)
			const timeSpan = container.querySelector(".font-mono");
			expect(timeSpan?.classList.contains("text-yellow-500")).toBe(true);
		});

		it("shows warning state at 25 seconds", () => {
			const { container } = render(<ExerciseTimer timeLimit={25} countdown />);

			// Between 10 and 30 should show warning
			const timeSpan = container.querySelector(".font-mono");
			expect(timeSpan?.classList.contains("text-yellow-500")).toBe(true);
		});

		it("shows critical state at 10 seconds", () => {
			const { container } = render(<ExerciseTimer timeLimit={10} countdown />);

			// Should have critical styling (red)
			const timeSpan = container.querySelector(".font-mono");
			expect(timeSpan?.classList.contains("text-red-500")).toBe(true);
		});

		it("shows critical state at 5 seconds", () => {
			const { container } = render(<ExerciseTimer timeLimit={5} countdown />);

			const timeSpan = container.querySelector(".font-mono");
			expect(timeSpan?.classList.contains("text-red-500")).toBe(true);
		});

		it("applies muted style when paused", () => {
			const onPauseToggle = mock(() => {});
			const { container } = render(
				<ExerciseTimer
					timeLimit={60}
					countdown
					isPaused
					showPauseControl
					onPauseToggle={onPauseToggle}
				/>
			);

			const timeSpan = container.querySelector(".font-mono");
			expect(timeSpan?.classList.contains("text-muted-foreground")).toBe(true);
		});
	});

	describe("external state sync", () => {
		it("syncs with external timeElapsed prop changes", () => {
			const { rerender } = render(<ExerciseTimer timeLimit={60} countdown timeElapsed={0} />);

			expect(screen.getByText("1:00")).toBeDefined();

			// Update timeElapsed externally
			rerender(<ExerciseTimer timeLimit={60} countdown timeElapsed={30} />);

			expect(screen.getByText("0:30")).toBeDefined();
		});

		it("syncs with timeLimit prop changes", () => {
			const { rerender } = render(<ExerciseTimer timeLimit={60} countdown />);

			expect(screen.getByText("1:00")).toBeDefined();

			// Update timeLimit externally
			rerender(<ExerciseTimer timeLimit={120} countdown />);

			expect(screen.getByText("2:00")).toBeDefined();
		});
	});

	describe("accessibility", () => {
		it("pause button has correct aria-label when running", () => {
			const onPauseToggle = mock(() => {});

			render(
				<ExerciseTimer
					timeLimit={60}
					showPauseControl
					onPauseToggle={onPauseToggle}
					isPaused={false}
				/>
			);

			expect(screen.getByRole("button", { name: "Pause timer" })).toBeDefined();
		});

		it("pause button has correct aria-label when paused", () => {
			const onPauseToggle = mock(() => {});

			render(
				<ExerciseTimer timeLimit={60} showPauseControl onPauseToggle={onPauseToggle} isPaused />
			);

			expect(screen.getByRole("button", { name: "Resume timer" })).toBeDefined();
		});

		it("pause button has button type", () => {
			const onPauseToggle = mock(() => {});

			render(<ExerciseTimer timeLimit={60} showPauseControl onPauseToggle={onPauseToggle} />);

			const button = screen.getByRole("button");
			expect(button.getAttribute("type")).toBe("button");
		});

		it("progress bar has progressbar role", () => {
			render(<ExerciseTimer timeLimit={60} countdown />);

			expect(screen.getByRole("progressbar")).toBeDefined();
		});
	});

	describe("custom className", () => {
		it("applies custom className", () => {
			const { container } = render(<ExerciseTimer timeLimit={60} className="custom-class" />);

			expect(container.querySelector(".custom-class")).toBeDefined();
		});
	});

	describe("time formatting", () => {
		it("formats single digit seconds with leading zero", () => {
			render(<ExerciseTimer timeLimit={5} countdown />);

			expect(screen.getByText("0:05")).toBeDefined();
		});

		it("formats single digit minutes without leading zero", () => {
			render(<ExerciseTimer timeLimit={65} countdown />);

			expect(screen.getByText("1:05")).toBeDefined();
		});

		it("formats double digit minutes", () => {
			render(<ExerciseTimer timeLimit={605} countdown />);

			expect(screen.getByText("10:05")).toBeDefined();
		});

		it("formats hours with leading zeros for minutes and seconds", () => {
			render(<ExerciseTimer timeLimit={3661} countdown />);

			expect(screen.getByText("1:01:01")).toBeDefined();
		});
	});
});
