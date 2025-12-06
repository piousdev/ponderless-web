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

// Mock the hooks used by child components
mock.module("@/hooks", () => ({
	useStreak: () => ({ data: null, isLoading: false }),
	useUnreadCount: () => ({ data: { count: 0 }, isLoading: false }),
	useNotifications: () => ({ data: null, isLoading: false }),
	useMarkNotificationRead: () => ({ mutate: () => {}, isPending: false }),
	useMarkAllNotificationsRead: () => ({ mutate: () => {}, isPending: false }),
	useIsMobile: () => false,
}));

import { SidebarProvider } from "@/components/ui/sidebar";
import { Header } from "./header";

afterEach(cleanup);

// Wrapper component with required provider
function TestWrapper({ children }: { children: React.ReactNode }) {
	return <SidebarProvider>{children}</SidebarProvider>;
}

describe("Header", () => {
	it("renders title when provided", () => {
		render(<Header user={mockUser} title="Dashboard" />, { wrapper: TestWrapper });
		expect(screen.getByText("Dashboard")).toBeDefined();
	});

	it("renders without title", () => {
		render(<Header user={mockUser} />, { wrapper: TestWrapper });
		// Should not throw
		expect(screen.queryByRole("heading")).toBeNull();
	});

	it("renders user menu", () => {
		render(<Header user={mockUser} />, { wrapper: TestWrapper });
		// User menu shows avatar with initials
		expect(screen.getByText("TU")).toBeDefined();
	});

	it("renders sidebar toggle by default", () => {
		render(<Header user={mockUser} />, { wrapper: TestWrapper });
		// SidebarTrigger should be present (look for Toggle Sidebar text)
		expect(screen.getByText("Toggle Sidebar")).toBeDefined();
	});

	it("hides sidebar toggle when showSidebarToggle is false", () => {
		render(<Header user={mockUser} showSidebarToggle={false} />, { wrapper: TestWrapper });
		// No toggle sidebar button
		expect(screen.queryByText("Toggle Sidebar")).toBeNull();
		// Header should still render with other buttons (user menu, streak, notifications)
		const buttons = screen.queryAllByRole("button");
		expect(buttons.length).toBeGreaterThan(0);
	});
});
