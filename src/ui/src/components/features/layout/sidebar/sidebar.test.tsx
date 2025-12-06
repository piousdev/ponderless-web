import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

const mockUser = {
	id: "1",
	email: "test@example.com",
	name: "Test User",
	image: null,
	emailVerified: true,
	createdAt: new Date(),
	updatedAt: new Date(),
};

// Mock the auth module - useSession returns the mock user
mock.module("@/lib/auth", () => ({
	AuthProvider: ({ children }: { children: ReactNode }) => children,
	useAuth: () => ({
		user: mockUser,
		isPending: false,
		error: null,
		refetch: () => {},
	}),
	useSession: () => ({
		data: { user: mockUser, session: { id: "session-1" } },
		isPending: false,
		error: null,
	}),
	signIn: {},
	signOut: () => Promise.resolve(),
	signUp: {},
	authClient: {},
	resetPassword: {},
}));

import { SidebarProvider } from "@/components/ui/sidebar";
import { Sidebar } from "./sidebar";

afterEach(cleanup);

// Wrapper component with required provider
function TestWrapper({ children }: { children: React.ReactNode }) {
	return <SidebarProvider>{children}</SidebarProvider>;
}

describe("Sidebar", () => {
	it("renders the app name", () => {
		render(<Sidebar user={mockUser} />, { wrapper: TestWrapper });
		expect(screen.getByText("Ponderless")).toBeDefined();
	});

	it("renders navigation items", () => {
		render(<Sidebar user={mockUser} />, { wrapper: TestWrapper });
		// Nav items use labels: Dashboard, Practice, Progress, Achievements
		expect(screen.getByText("Dashboard")).toBeDefined();
		expect(screen.getByText("Practice")).toBeDefined();
		expect(screen.getByText("Progress")).toBeDefined();
		expect(screen.getByText("Achievements")).toBeDefined();
	});

	it("renders settings link", () => {
		render(<Sidebar user={mockUser} />, { wrapper: TestWrapper });
		expect(screen.getByText("Settings")).toBeDefined();
	});

	it("renders user info when user is provided", () => {
		render(<Sidebar user={mockUser} />, { wrapper: TestWrapper });
		expect(screen.getByText("Test User")).toBeDefined();
	});

	it("handles null user gracefully", () => {
		render(<Sidebar user={null} />, { wrapper: TestWrapper });
		// Should not throw and should render sidebar structure
		expect(screen.getByText("Ponderless")).toBeDefined();
	});
});
