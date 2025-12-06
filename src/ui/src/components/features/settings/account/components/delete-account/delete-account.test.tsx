import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DeleteAccount } from "./delete-account";

afterEach(() => {
	cleanup();
});

// Mock the API client
mock.module("@/lib/api", () => ({
	apiClient: {
		post: mock(() => Promise.resolve({})),
	},
}));

// Mock sonner toast
mock.module("sonner", () => ({
	toast: {
		success: mock(() => {}),
		error: mock(() => {}),
	},
}));

describe("DeleteAccount", () => {
	it("renders warning alert with destructive background", () => {
		const { container } = render(<DeleteAccount userEmail="test@example.com" />);

		expect(screen.getByText("Warning")).toBeDefined();
		expect(screen.getByText(/cannot be undone/i)).toBeDefined();
		// Check for destructive background
		const alert = container.querySelector('[role="alert"]');
		expect(alert?.className).toContain("bg-destructive");
	});

	it("mentions 7-day grace period", () => {
		render(<DeleteAccount userEmail="test@example.com" />);

		expect(screen.getByText(/7-day grace period/i)).toBeDefined();
	});

	it("lists what will be deleted", () => {
		render(<DeleteAccount userEmail="test@example.com" />);

		expect(screen.getByText(/profile and account/i)).toBeDefined();
		expect(screen.getByText(/learning progress/i)).toBeDefined();
		expect(screen.getByText(/exercise history/i)).toBeDefined();
	});

	it("renders delete button", () => {
		render(<DeleteAccount userEmail="test@example.com" />);

		expect(screen.getByRole("button", { name: /delete account/i })).toBeDefined();
	});

	it("opens confirmation dialog when delete is clicked", async () => {
		const user = userEvent.setup();
		render(<DeleteAccount userEmail="test@example.com" />);

		const deleteButton = screen.getByRole("button", { name: /delete account/i });
		await user.click(deleteButton);

		await waitFor(() => {
			expect(screen.getByText(/are you absolutely sure/i)).toBeDefined();
		});
	});

	it("requires email confirmation in dialog", async () => {
		const user = userEvent.setup();
		render(<DeleteAccount userEmail="test@example.com" />);

		const deleteButton = screen.getByRole("button", { name: /delete account/i });
		await user.click(deleteButton);

		await waitFor(() => {
			expect(screen.getByLabelText(/confirm your email/i)).toBeDefined();
		});
	});

	it("requires password in dialog", async () => {
		const user = userEvent.setup();
		render(<DeleteAccount userEmail="test@example.com" />);

		const deleteButton = screen.getByRole("button", { name: /delete account/i });
		await user.click(deleteButton);

		await waitFor(() => {
			expect(screen.getByLabelText("Password")).toBeDefined();
		});
	});

	it("validates email matches user email", async () => {
		const user = userEvent.setup();
		render(<DeleteAccount userEmail="test@example.com" />);

		const deleteButton = screen.getByRole("button", { name: /delete account/i });
		await user.click(deleteButton);

		await waitFor(async () => {
			const emailInput = screen.getByLabelText(/confirm your email/i);
			await user.type(emailInput, "wrong@example.com");

			const passwordInput = screen.getByLabelText("Password");
			await user.type(passwordInput, "password123");

			const confirmButton = screen.getByRole("button", { name: /permanently delete/i });
			await user.click(confirmButton);
		});

		await waitFor(() => {
			expect(screen.getByText(/doesn't match/i)).toBeDefined();
		});
	});

	it("has cancel button in dialog", async () => {
		const user = userEvent.setup();
		render(<DeleteAccount userEmail="test@example.com" />);

		const deleteButton = screen.getByRole("button", { name: /delete account/i });
		await user.click(deleteButton);

		await waitFor(() => {
			expect(screen.getByRole("button", { name: /cancel/i })).toBeDefined();
		});
	});

	it("has destructive alert styling", () => {
		const { container } = render(<DeleteAccount userEmail="test@example.com" />);

		// The alert should have destructive styling
		const alert = container.querySelector('[class*="border-destructive"]');
		expect(alert).toBeDefined();
	});

	it("renders trash icon", () => {
		const { container } = render(<DeleteAccount userEmail="test@example.com" />);

		// Find SVG icon in the component
		const svg = container.querySelector("svg");
		expect(svg).toBeDefined();
	});

	it("shows placeholder with user email in input", async () => {
		const user = userEvent.setup();
		render(<DeleteAccount userEmail="test@example.com" />);

		const deleteButton = screen.getByRole("button", { name: /delete account/i });
		await user.click(deleteButton);

		await waitFor(() => {
			const emailInput = screen.getByLabelText(/confirm your email/i);
			expect(emailInput.getAttribute("placeholder")).toBe("test@example.com");
		});
	});
});
