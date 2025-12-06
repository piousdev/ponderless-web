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
}));

import { AppShell } from "./app-shell";

afterEach(cleanup);

describe("AppShell", () => {
	it("renders the sidebar with app name", () => {
		render(
			<AppShell user={mockUser} title="Dashboard" pathname="/dashboard">
				<div>Content</div>
			</AppShell>
		);
		// Multiple elements have "Ponderless" text (sidebar logo and breadcrumb)
		const elements = screen.getAllByText("Ponderless");
		expect(elements.length).toBeGreaterThan(0);
	});

	it("renders children content", () => {
		render(
			<AppShell user={mockUser} title="Dashboard" pathname="/dashboard">
				<div data-testid="test-content">Test Content</div>
			</AppShell>
		);
		expect(screen.getByTestId("test-content")).toBeDefined();
		expect(screen.getByText("Test Content")).toBeDefined();
	});

	it("renders the header with title", () => {
		render(
			<AppShell user={mockUser} title="Dashboard" pathname="/dashboard">
				<div>Content</div>
			</AppShell>
		);
		// Title appears in breadcrumb
		const titles = screen.getAllByText("Dashboard");
		expect(titles.length).toBeGreaterThan(0);
	});

	it("renders navigation items", () => {
		render(
			<AppShell user={mockUser} pathname="/practice">
				<div>Content</div>
			</AppShell>
		);
		// Dashboard link in nav (uses "Dashboard" label, not "Home")
		const dashboardLinks = screen.getAllByText("Dashboard");
		expect(dashboardLinks.length).toBeGreaterThan(0);
		expect(screen.getByText("Practice")).toBeDefined();
		expect(screen.getByText("Progress")).toBeDefined();
	});

	it("renders user info in sidebar", () => {
		render(
			<AppShell user={mockUser} pathname="/dashboard">
				<div>Content</div>
			</AppShell>
		);
		expect(screen.getByText("Test User")).toBeDefined();
	});

	it("handles null user gracefully", () => {
		render(
			<AppShell user={null} pathname="/dashboard">
				<div>Content</div>
			</AppShell>
		);
		// Should render without crashing
		const elements = screen.getAllByText("Ponderless");
		expect(elements.length).toBeGreaterThan(0);
	});

	it("uses default pathname when not provided", () => {
		render(
			<AppShell user={mockUser}>
				<div>Content</div>
			</AppShell>
		);
		// Should render without errors
		const elements = screen.getAllByText("Ponderless");
		expect(elements.length).toBeGreaterThan(0);
	});
});
