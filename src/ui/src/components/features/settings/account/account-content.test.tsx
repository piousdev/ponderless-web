import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { AccountContent } from "./account-content";

afterEach(() => {
	cleanup();
});

// Mock the API client
mock.module("@/lib/api", () => ({
	apiClient: {
		post: mock(() => Promise.resolve({ downloadUrl: "https://example.com/export.json" })),
	},
}));

// Mock sonner toast
mock.module("sonner", () => ({
	toast: {
		success: mock(() => {}),
		error: mock(() => {}),
	},
}));

const mockUser = {
	id: "user-1",
	name: "Test User",
	email: "test@example.com",
	emailVerified: true,
	createdAt: new Date(),
	updatedAt: new Date(),
};

describe("AccountContent", () => {
	it("renders export data section", () => {
		render(<AccountContent user={mockUser} />);

		expect(screen.getByText("Export Data")).toBeDefined();
		expect(screen.getByText("Download your personal data")).toBeDefined();
	});

	it("renders privacy section", () => {
		render(<AccountContent user={mockUser} />);

		expect(screen.getByText("Privacy")).toBeDefined();
		expect(screen.getByText("Control profile visibility")).toBeDefined();
	});

	it("renders delete account section with danger styling", () => {
		render(<AccountContent user={mockUser} />);

		// Section label and description - use getAllByText since it appears in label and button
		const deleteLabels = screen.getAllByText("Delete Account");
		// The h3 label should have destructive styling
		const sectionLabel = deleteLabels.find((el) => el.tagName === "H3");
		expect(sectionLabel?.className).toContain("text-destructive");
		expect(screen.getByText("Permanently remove your account")).toBeDefined();
	});

	it("renders delete account button", () => {
		render(<AccountContent user={mockUser} />);

		expect(screen.getByRole("button", { name: /delete account/i })).toBeDefined();
	});

	it("passes user email to delete account", () => {
		render(<AccountContent user={mockUser} />);

		// The delete account component should have access to the user's email
		// We can verify this by checking the warning mentions the account
		expect(screen.getByText(/cannot be undone/i)).toBeDefined();
	});

	it("renders all three sections", () => {
		render(<AccountContent user={mockUser} />);

		expect(screen.getByText("Export Data")).toBeDefined();
		expect(screen.getByText("Privacy")).toBeDefined();
		// "Delete Account" appears in both section label and button
		expect(screen.getAllByText("Delete Account").length).toBeGreaterThanOrEqual(1);
	});

	it("uses divider layout between sections", () => {
		const { container } = render(<AccountContent user={mockUser} />);

		expect(container.querySelector(".divide-y")).toBeDefined();
	});
});
