import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { SidebarUser } from "./user";

afterEach(cleanup);

// Wrapper component with required provider
function TestWrapper({ children }: { children: React.ReactNode }) {
	return <SidebarProvider>{children}</SidebarProvider>;
}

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

describe("SidebarUser", () => {
	it("renders sign in link when no user", () => {
		mockUseSession.mockReturnValue({
			data: null,
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<SidebarUser />, { wrapper: TestWrapper });
		expect(screen.getByText("Sign In")).toBeDefined();
	});

	it("renders user name when authenticated", () => {
		mockUseSession.mockReturnValue({
			data: { user: mockUser },
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<SidebarUser />, { wrapper: TestWrapper });
		expect(screen.getByText("Test User")).toBeDefined();
	});

	it("renders user email when authenticated", () => {
		mockUseSession.mockReturnValue({
			data: { user: mockUser },
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<SidebarUser />, { wrapper: TestWrapper });
		expect(screen.getByText("test@example.com")).toBeDefined();
	});

	it("renders initials in avatar fallback", () => {
		mockUseSession.mockReturnValue({
			data: { user: mockUser },
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<SidebarUser />, { wrapper: TestWrapper });
		expect(screen.getByText("TU")).toBeDefined();
	});

	it("renders single initial for single name", () => {
		mockUseSession.mockReturnValue({
			data: { user: { ...mockUser, name: "John" } },
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<SidebarUser />, { wrapper: TestWrapper });
		expect(screen.getByText("J")).toBeDefined();
	});

	it("renders ? for null name", () => {
		mockUseSession.mockReturnValue({
			data: { user: { ...mockUser, name: null as unknown as string } },
			isPending: false,
			error: null,
			refetch: mock(() => {}),
		});
		render(<SidebarUser />, { wrapper: TestWrapper });
		expect(screen.getByText("?")).toBeDefined();
	});
});
