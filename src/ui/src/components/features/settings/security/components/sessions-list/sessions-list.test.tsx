import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as hooks from "@/hooks";
import { SessionsList } from "./sessions-list";
import type { Session } from "./sessions-list.types";

afterEach(() => {
	cleanup();
});

// Mock sonner toast
mock.module("sonner", () => ({
	toast: {
		success: mock(() => {}),
		error: mock(() => {}),
	},
}));

const mockSessions: readonly Session[] = [
	{
		id: "session-1",
		deviceName: "MacBook Pro",
		browser: "Chrome",
		os: "macOS",
		location: "Unknown",
		ipAddress: "192.168.1.1",
		lastActive: new Date(),
		isCurrent: true,
	},
	{
		id: "session-2",
		deviceName: "iPhone",
		browser: "Safari",
		os: "iOS",
		location: "Unknown",
		ipAddress: "192.168.1.2",
		lastActive: new Date(Date.now() - 2 * 60 * 60 * 1000),
		isCurrent: false,
	},
];

// Mock sessions for testing infinite scroll (more than 3 sessions)
const mockManySessions: readonly Session[] = [
	{
		id: "session-1",
		deviceName: "MacBook Pro",
		browser: "Chrome",
		os: "macOS",
		location: "Unknown",
		ipAddress: "192.168.1.1",
		lastActive: new Date(),
		isCurrent: true,
	},
	{
		id: "session-2",
		deviceName: "iPhone",
		browser: "Safari",
		os: "iOS",
		location: "Unknown",
		ipAddress: "192.168.1.2",
		lastActive: new Date(Date.now() - 1 * 60 * 60 * 1000),
		isCurrent: false,
	},
	{
		id: "session-3",
		deviceName: "iPad",
		browser: "Safari",
		os: "iPadOS",
		location: "Unknown",
		ipAddress: "192.168.1.3",
		lastActive: new Date(Date.now() - 2 * 60 * 60 * 1000),
		isCurrent: false,
	},
	{
		id: "session-4",
		deviceName: "Windows PC",
		browser: "Firefox",
		os: "Windows",
		location: "Unknown",
		ipAddress: "192.168.1.4",
		lastActive: new Date(Date.now() - 3 * 60 * 60 * 1000),
		isCurrent: false,
	},
	{
		id: "session-5",
		deviceName: "Android Phone",
		browser: "Chrome",
		os: "Android",
		location: "Unknown",
		ipAddress: "192.168.1.5",
		lastActive: new Date(Date.now() - 4 * 60 * 60 * 1000),
		isCurrent: false,
	},
];

function createWrapper() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
			},
		},
	});
	return ({ children }: { children: React.ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
}

describe("SessionsList", () => {
	let useSessionsSpy: ReturnType<typeof spyOn>;
	let useRevokeSessionSpy: ReturnType<typeof spyOn>;
	let useRevokeAllSessionsSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		// Mock the hooks
		useSessionsSpy = spyOn(hooks, "useSessions").mockReturnValue({
			data: mockSessions as Session[],
			isLoading: false,
			error: null,
		} as ReturnType<typeof hooks.useSessions>);

		useRevokeSessionSpy = spyOn(hooks, "useRevokeSession").mockReturnValue({
			mutateAsync: mock(() => Promise.resolve({ success: true, message: "ok" })),
			isPending: false,
			variables: undefined,
		} as unknown as ReturnType<typeof hooks.useRevokeSession>);

		useRevokeAllSessionsSpy = spyOn(hooks, "useRevokeAllSessions").mockReturnValue({
			mutateAsync: mock(() => Promise.resolve({ success: true, message: "ok" })),
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useRevokeAllSessions>);
	});

	afterEach(() => {
		useSessionsSpy.mockRestore();
		useRevokeSessionSpy.mockRestore();
		useRevokeAllSessionsSpy.mockRestore();
	});

	it("renders session list", () => {
		render(<SessionsList />, { wrapper: createWrapper() });

		expect(screen.getByText("MacBook Pro")).toBeDefined();
		expect(screen.getByText("iPhone")).toBeDefined();
	});

	it("shows current badge for current session", () => {
		render(<SessionsList />, { wrapper: createWrapper() });

		expect(screen.getByText("Current")).toBeDefined();
	});

	it("shows device and browser info", () => {
		render(<SessionsList />, { wrapper: createWrapper() });

		expect(screen.getByText("Chrome on macOS")).toBeDefined();
		expect(screen.getByText("Safari on iOS")).toBeDefined();
	});

	it("does not display IP addresses in the UI", () => {
		render(<SessionsList />, { wrapper: createWrapper() });

		// IP addresses should not be visible in the UI for privacy/security
		expect(screen.queryByText("192.168.1.1")).toBeNull();
		expect(screen.queryByText("192.168.1.2")).toBeNull();
	});

	it("shows Active now for current session", () => {
		render(<SessionsList />, { wrapper: createWrapper() });

		expect(screen.getByText("Active now")).toBeDefined();
	});

	it("shows relative time for other sessions", () => {
		render(<SessionsList />, { wrapper: createWrapper() });

		// Should show "2 hours ago" or similar
		expect(screen.getByText(/hours ago/i)).toBeDefined();
	});

	it("shows sign out button for non-current sessions", () => {
		render(<SessionsList />, { wrapper: createWrapper() });

		const signOutButtons = screen.getAllByRole("button", { name: /sign out/i });
		// One for individual session, one for "sign out all others"
		expect(signOutButtons.length).toBeGreaterThanOrEqual(1);
	});

	it("shows only active session message when there is only the current session", () => {
		useSessionsSpy.mockReturnValue({
			data: [mockSessions[0]] as Session[],
			isLoading: false,
			error: null,
		} as ReturnType<typeof hooks.useSessions>);

		render(<SessionsList />, { wrapper: createWrapper() });

		expect(screen.getByText("This is your only active session.")).toBeDefined();
	});

	it("shows sign out all others button when there are other sessions", () => {
		render(<SessionsList />, { wrapper: createWrapper() });

		expect(screen.getByRole("button", { name: /sign out all others/i })).toBeDefined();
	});

	it("opens confirmation dialog when signing out a session", async () => {
		const user = userEvent.setup();
		render(<SessionsList />, { wrapper: createWrapper() });

		// Click the sign out button for the non-current session
		const signOutButton = screen.getByRole("button", { name: /sign out this session/i });
		await user.click(signOutButton);

		await waitFor(() => {
			expect(screen.getByText(/sign out this device/i)).toBeDefined();
		});
	});

	it("shows error state", () => {
		useSessionsSpy.mockReturnValue({
			data: undefined,
			isLoading: false,
			error: new Error("Failed to load"),
		} as ReturnType<typeof hooks.useSessions>);

		render(<SessionsList />, { wrapper: createWrapper() });

		expect(screen.getByText(/failed to load sessions/i)).toBeDefined();
	});

	it("calls onSessionRevoked when signing out a session", async () => {
		const user = userEvent.setup();
		const onSessionRevoked = mock(() => {});

		render(<SessionsList onSessionRevoked={onSessionRevoked} />, { wrapper: createWrapper() });

		// Open confirmation dialog
		const signOutButton = screen.getByRole("button", { name: /sign out this session/i });
		await user.click(signOutButton);

		// Confirm sign out
		const confirmButton = await screen.findByRole("button", { name: "Sign out" });
		await user.click(confirmButton);

		await waitFor(() => {
			expect(onSessionRevoked).toHaveBeenCalledWith("session-2");
		});
	});

	it("opens confirmation dialog for sign out all", async () => {
		const user = userEvent.setup();
		render(<SessionsList />, { wrapper: createWrapper() });

		const signOutAllButton = screen.getByRole("button", { name: /sign out all others/i });
		await user.click(signOutAllButton);

		await waitFor(() => {
			expect(screen.getByText(/sign out all other devices/i)).toBeDefined();
		});
	});

	it("calls onAllSessionsRevoked when signing out all", async () => {
		const user = userEvent.setup();
		const onAllSessionsRevoked = mock(() => {});

		render(<SessionsList onAllSessionsRevoked={onAllSessionsRevoked} />, {
			wrapper: createWrapper(),
		});

		// Open confirmation dialog
		const signOutAllButton = screen.getByRole("button", { name: /sign out all others/i });
		await user.click(signOutAllButton);

		// Confirm
		const confirmButton = await screen.findByRole("button", { name: "Sign out all" });
		await user.click(confirmButton);

		await waitFor(() => {
			expect(onAllSessionsRevoked).toHaveBeenCalled();
		});
	});

	it("shows only first 3 sessions initially with load more button", () => {
		useSessionsSpy.mockReturnValue({
			data: mockManySessions as Session[],
			isLoading: false,
			error: null,
		} as ReturnType<typeof hooks.useSessions>);

		render(<SessionsList />, { wrapper: createWrapper() });

		// Should show first 3 sessions (current + 2 most recent)
		expect(screen.getByText("MacBook Pro")).toBeDefined();
		expect(screen.getByText("iPhone")).toBeDefined();
		expect(screen.getByText("iPad")).toBeDefined();

		// Should NOT show sessions 4 and 5 initially
		expect(screen.queryByText("Windows PC")).toBeNull();
		expect(screen.queryByText("Android Phone")).toBeNull();

		// Should show load more button
		expect(screen.getByRole("button", { name: /load 2 more sessions/i })).toBeDefined();
	});

	it("loads more sessions when clicking load more button", async () => {
		const user = userEvent.setup();
		useSessionsSpy.mockReturnValue({
			data: mockManySessions as Session[],
			isLoading: false,
			error: null,
		} as ReturnType<typeof hooks.useSessions>);

		render(<SessionsList />, { wrapper: createWrapper() });

		// Initially hidden
		expect(screen.queryByText("Windows PC")).toBeNull();
		expect(screen.queryByText("Android Phone")).toBeNull();

		// Click load more
		const loadMoreButton = screen.getByRole("button", { name: /load 2 more sessions/i });
		await user.click(loadMoreButton);

		// Should now show all sessions
		await waitFor(() => {
			expect(screen.getByText("Windows PC")).toBeDefined();
			expect(screen.getByText("Android Phone")).toBeDefined();
		});

		// Load more button should be hidden
		expect(screen.queryByRole("button", { name: /load.*more/i })).toBeNull();
	});

	it("shows skeleton loading state", () => {
		useSessionsSpy.mockReturnValue({
			data: undefined,
			isLoading: true,
			error: null,
		} as ReturnType<typeof hooks.useSessions>);

		render(<SessionsList />, { wrapper: createWrapper() });

		// Should show skeleton loaders (animate-pulse class)
		const skeletons = document.querySelectorAll(".animate-pulse");
		expect(skeletons.length).toBeGreaterThan(0);
	});
});
