import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SessionProgressBar } from "./session-progress-bar";

afterEach(cleanup);

describe("SessionProgressBar", () => {
	const defaultProgress = {
		current: 3,
		total: 10,
		completed: 2,
		percentage: 30,
	};

	it("renders progress text", () => {
		render(<SessionProgressBar progress={defaultProgress} />);

		expect(screen.getByText("3 / 10")).toBeDefined();
	});

	it("renders progress bar with correct aria attributes", () => {
		render(<SessionProgressBar progress={defaultProgress} />);

		const progressBar = screen.getByRole("progressbar");
		expect(progressBar.getAttribute("aria-valuenow")).toBe("30");
		expect(progressBar.getAttribute("aria-valuemin")).toBe("0");
		expect(progressBar.getAttribute("aria-valuemax")).toBe("100");
		expect(progressBar.getAttribute("aria-label")).toBe("Exercise 3 of 10");
	});

	it("renders module name when provided", () => {
		render(<SessionProgressBar progress={defaultProgress} moduleName="Critical Thinking" />);

		expect(screen.getByText("Critical Thinking")).toBeDefined();
	});

	it("does not render module name when not provided", () => {
		render(<SessionProgressBar progress={defaultProgress} />);

		expect(screen.queryByText("Critical Thinking")).toBeNull();
	});

	describe("timer display", () => {
		it("does not show timer by default", () => {
			render(<SessionProgressBar progress={defaultProgress} />);

			expect(screen.queryByText(/:/)).toBeNull();
		});

		it("shows timer when showTimer is true and timeRemaining is provided", () => {
			render(<SessionProgressBar progress={defaultProgress} showTimer timeRemaining={125} />);

			expect(screen.getByText("2:05")).toBeDefined();
		});

		it("formats time with hours when needed", () => {
			render(<SessionProgressBar progress={defaultProgress} showTimer timeRemaining={3665} />);

			expect(screen.getByText("1:01:05")).toBeDefined();
		});

		it("shows pause button when onPauseToggle is provided", () => {
			const onPauseToggle = mock(() => {});
			render(
				<SessionProgressBar
					progress={defaultProgress}
					showTimer
					timeRemaining={60}
					onPauseToggle={onPauseToggle}
				/>
			);

			expect(screen.getByRole("button", { name: "Pause timer" })).toBeDefined();
		});

		it("shows play button when paused", () => {
			const onPauseToggle = mock(() => {});
			render(
				<SessionProgressBar
					progress={defaultProgress}
					showTimer
					timeRemaining={60}
					isPaused
					onPauseToggle={onPauseToggle}
				/>
			);

			expect(screen.getByRole("button", { name: "Resume timer" })).toBeDefined();
		});

		it("calls onPauseToggle when pause button is clicked", async () => {
			const user = userEvent.setup();
			const onPauseToggle = mock(() => {});
			render(
				<SessionProgressBar
					progress={defaultProgress}
					showTimer
					timeRemaining={60}
					onPauseToggle={onPauseToggle}
				/>
			);

			await user.click(screen.getByRole("button", { name: "Pause timer" }));

			expect(onPauseToggle).toHaveBeenCalledTimes(1);
		});
	});

	describe("progress markers", () => {
		it("renders correct number of markers", () => {
			render(
				<SessionProgressBar progress={{ current: 2, total: 5, completed: 1, percentage: 40 }} />
			);

			const progressBar = screen.getByRole("progressbar");
			// Markers are rendered inside the progress bar
			const markers = progressBar.querySelectorAll(".rounded-full");
			expect(markers.length).toBe(5);
		});
	});

	it("applies custom className", () => {
		const { container } = render(
			<SessionProgressBar progress={defaultProgress} className="custom-class" />
		);

		expect(container.querySelector(".custom-class")).toBeDefined();
	});
});
