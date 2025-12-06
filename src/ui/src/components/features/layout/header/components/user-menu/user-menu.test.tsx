import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { UserMenu } from "./user-menu";

afterEach(cleanup);

const mockUser = {
	id: "1",
	email: "test@example.com",
	name: "Test User",
	image: null,
	emailVerified: true,
	createdAt: new Date(),
	updatedAt: new Date(),
};

// Mock the useSession hook
const mockUseSession = mock(() => ({
	data: null as { user: typeof mockUser } | null,
	isPending: false,
	error: null,
	refetch: mock(() => {}),
}));

mock.module("@/lib/auth", () => ({
	useSession: mockUseSession,
	signOut: mock(() => Promise.resolve()),
}));

describe("UserMenu", () => {
	it("renders sign in button when no user", () => {
		mockUseSession.mockReturnValue({
			data: null,
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<UserMenu />);
		expect(screen.getByText("Sign In")).toBeDefined();
	});

	it("renders avatar when user is authenticated", () => {
		mockUseSession.mockReturnValue({
			data: { user: mockUser },
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<UserMenu />);
		// Avatar should be present
		const button = screen.getByRole("button");
		expect(button).toBeDefined();
	});

	it("renders initials in avatar fallback", () => {
		mockUseSession.mockReturnValue({
			data: { user: mockUser },
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<UserMenu />);
		expect(screen.getByText("TU")).toBeDefined();
	});

	it("renders ? for null name", () => {
		mockUseSession.mockReturnValue({
			data: { user: { ...mockUser, name: null as unknown as string } },
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<UserMenu />);
		expect(screen.getByText("?")).toBeDefined();
	});
});
