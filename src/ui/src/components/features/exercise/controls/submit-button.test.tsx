import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SubmitButton } from "./submit-button";

afterEach(cleanup);

describe("SubmitButton", () => {
	describe("rendering", () => {
		it("renders submit button with default text", () => {
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} />);

			expect(screen.getByRole("button", { name: /Submit/i })).toBeDefined();
		});

		it("renders 'Finish' text when isLastExercise is true", () => {
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} isLastExercise />);

			expect(screen.getByRole("button", { name: /Finish/i })).toBeDefined();
		});

		it("renders custom submit text when provided", () => {
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} submitText="Continue" />);

			expect(screen.getByRole("button", { name: /Continue/i })).toBeDefined();
		});

		it("renders skip button when onSkip is provided", () => {
			const onSubmit = mock(() => {});
			const onSkip = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} onSkip={onSkip} />);

			expect(screen.getByRole("button", { name: /Skip/i })).toBeDefined();
		});

		it("does not render skip button when onSkip is not provided", () => {
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} />);

			expect(screen.queryByRole("button", { name: /Skip/i })).toBeNull();
		});
	});

	describe("submit behavior", () => {
		it("calls onSubmit when submit button is clicked", async () => {
			const user = userEvent.setup();
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} />);

			await user.click(screen.getByRole("button", { name: /Submit/i }));

			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		it("disables submit button when disabled is true", () => {
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} disabled />);

			const button = screen.getByRole("button", { name: /Submit/i });
			expect((button as HTMLButtonElement).disabled).toBe(true);
		});

		it("does not call onSubmit when disabled", async () => {
			const user = userEvent.setup();
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} disabled />);

			await user.click(screen.getByRole("button", { name: /Submit/i }));

			expect(onSubmit).not.toHaveBeenCalled();
		});
	});

	describe("skip behavior", () => {
		it("calls onSkip when skip button is clicked", async () => {
			const user = userEvent.setup();
			const onSubmit = mock(() => {});
			const onSkip = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} onSkip={onSkip} />);

			await user.click(screen.getByRole("button", { name: /Skip/i }));

			expect(onSkip).toHaveBeenCalledTimes(1);
		});
	});

	describe("submitting state", () => {
		it("shows submitting text when isSubmitting is true", () => {
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} isSubmitting />);

			expect(screen.getByText(/Submitting/i)).toBeDefined();
		});

		it("disables submit button when isSubmitting is true", () => {
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} isSubmitting />);

			const button = screen.getByRole("button", { name: /Submitting/i });
			expect((button as HTMLButtonElement).disabled).toBe(true);
		});

		it("disables skip button when isSubmitting is true", () => {
			const onSubmit = mock(() => {});
			const onSkip = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} onSkip={onSkip} isSubmitting />);

			const skipButton = screen.getByRole("button", { name: /Skip/i });
			expect((skipButton as HTMLButtonElement).disabled).toBe(true);
		});

		it("does not call onSubmit when isSubmitting is true", async () => {
			const user = userEvent.setup();
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} isSubmitting />);

			await user.click(screen.getByRole("button", { name: /Submitting/i }));

			expect(onSubmit).not.toHaveBeenCalled();
		});
	});

	describe("accessibility", () => {
		it("submit button has type=button", () => {
			const onSubmit = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} />);

			const button = screen.getByRole("button", { name: /Submit/i });
			expect(button.getAttribute("type")).toBe("button");
		});

		it("skip button has type=button", () => {
			const onSubmit = mock(() => {});
			const onSkip = mock(() => {});

			render(<SubmitButton onSubmit={onSubmit} onSkip={onSkip} />);

			const skipButton = screen.getByRole("button", { name: /Skip/i });
			expect(skipButton.getAttribute("type")).toBe("button");
		});
	});

	describe("custom className", () => {
		it("applies custom className", () => {
			const onSubmit = mock(() => {});

			const { container } = render(<SubmitButton onSubmit={onSubmit} className="custom-class" />);

			expect(container.querySelector(".custom-class")).toBeDefined();
		});
	});
});
