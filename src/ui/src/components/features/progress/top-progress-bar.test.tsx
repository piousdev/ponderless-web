import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { TopProgressBar } from "./top-progress-bar";

afterEach(cleanup);

describe("TopProgressBar", () => {
	it("renders with progress value", () => {
		render(<TopProgressBar progress={50} />);
		const progressbar = screen.getByRole("progressbar");
		expect(progressbar).toBeDefined();
		expect(progressbar.getAttribute("aria-valuenow")).toBe("50");
	});

	it("clamps progress between 0 and 100", () => {
		const { rerender } = render(<TopProgressBar progress={150} />);
		const progressbar = screen.getByRole("progressbar");
		const bar = progressbar.querySelector("div");
		expect(bar?.style.width).toBe("100%");

		rerender(<TopProgressBar progress={-10} />);
		expect(bar?.style.width).toBe("0%");
	});

	it("does not render when not visible", () => {
		render(<TopProgressBar progress={50} visible={false} />);
		expect(screen.queryByRole("progressbar")).toBeNull();
	});

	it("renders indeterminate state without aria-valuenow", () => {
		render(<TopProgressBar progress={0} indeterminate />);
		const progressbar = screen.getByRole("progressbar");
		expect(progressbar.getAttribute("aria-valuenow")).toBeNull();
	});

	it("has fixed positioning at top", () => {
		render(<TopProgressBar progress={25} />);
		const progressbar = screen.getByRole("progressbar");
		expect(progressbar.className).toContain("fixed");
		expect(progressbar.className).toContain("top-0");
		expect(progressbar.className).toContain("z-50");
	});

	it("applies custom className", () => {
		render(<TopProgressBar progress={50} className="custom-class" />);
		const progressbar = screen.getByRole("progressbar");
		expect(progressbar.className).toContain("custom-class");
	});
});
