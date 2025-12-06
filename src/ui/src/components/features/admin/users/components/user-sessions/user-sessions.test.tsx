import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as hooks from "../../hooks";
import type { UserSession, UserSessionsResponse } from "../../users.types";
import { UserSessions } from "./user-sessions";

afterEach(() => {
	cleanup();
});

const mockSessions: readonly UserSession[] = [
	{
		id: "session-1",
		ipAddress: "192.168.1.1",
		userAgent:
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
		createdAt: "2024-03-20T10:00:00Z",
		expiresAt: "2024-04-20T10:00:00Z",
	},
	{
		id: "session-2",
		ipAddress: "192.168.1.2",
		userAgent:
			"Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
		createdAt: "2024-03-19T14:30:00Z",
		expiresAt: "2024-04-19T14:30:00Z",
	},
];

const mockSessionsResponse: UserSessionsResponse = {
	success: true,
	data: mockSessions,
};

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

describe("UserSessions", () => {
	let useUserSessionsSpy: ReturnType<typeof spyOn>;
	let useTerminateSessionSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		useUserSessionsSpy = spyOn(hooks, "useUserSessions").mockReturnValue({
			data: mockSessionsResponse,
			isLoading: false,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUserSessions>);

		useTerminateSessionSpy = spyOn(hooks, "useTerminateSession").mockReturnValue({
			mutate: mock(() => {}),
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useTerminateSession>);
	});

	afterEach(() => {
		useUserSessionsSpy.mockRestore();
		useTerminateSessionSpy.mockRestore();
	});

	it("renders sessions list", () => {
		render(<UserSessions userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText("Active Sessions")).toBeDefined();
	});

	it("shows browser name for each session", () => {
		render(<UserSessions userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText("Chrome")).toBeDefined();
		expect(screen.getByText("Safari")).toBeDefined();
	});

	it("shows IP addresses", () => {
		render(<UserSessions userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText("192.168.1.1")).toBeDefined();
		expect(screen.getByText("192.168.1.2")).toBeDefined();
	});

	it("shows terminate button for each session", () => {
		render(<UserSessions userId="user-1" />, { wrapper: createWrapper() });

		const terminateButtons = screen.getAllByRole("button", { name: /terminate session/i });
		expect(terminateButtons.length).toBe(2);
	});

	it("opens confirmation dialog when terminate clicked", async () => {
		const user = userEvent.setup();
		render(<UserSessions userId="user-1" />, { wrapper: createWrapper() });

		const terminateButtons = screen.getAllByRole("button", { name: /terminate session/i });
		const terminateButton = terminateButtons[0];
		if (!terminateButton) throw new Error("Terminate button not found");
		await user.click(terminateButton);

		await waitFor(() => {
			// After clicking, dialog should open with a confirmation text
			// "Terminate Session" text appears in multiple places, so just check there are more instances now
			const terminateTexts = screen.getAllByText(/terminate/i);
			expect(terminateTexts.length).toBeGreaterThan(2);
		});
	});

	it("calls terminate mutation when confirmed", async () => {
		const user = userEvent.setup();
		const mutateMock = mock(() => {});
		useTerminateSessionSpy.mockReturnValue({
			mutate: mutateMock,
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useTerminateSession>);

		render(<UserSessions userId="user-1" />, { wrapper: createWrapper() });

		// Open dialog
		const terminateButtons = screen.getAllByRole("button", { name: /terminate session/i });
		const terminateButton = terminateButtons[0];
		if (!terminateButton) throw new Error("Terminate button not found");
		await user.click(terminateButton);

		// Confirm
		const confirmButton = await screen.findByRole("button", { name: "Terminate" });
		await user.click(confirmButton);

		await waitFor(() => {
			expect(mutateMock).toHaveBeenCalledWith({
				userId: "user-1",
				sessionId: "session-1",
			});
		});
	});

	it("shows loading state", () => {
		useUserSessionsSpy.mockReturnValue({
			data: undefined,
			isLoading: true,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUserSessions>);

		render(<UserSessions userId="user-1" />, { wrapper: createWrapper() });

		const skeletons = document.querySelectorAll(".animate-pulse");
		expect(skeletons.length).toBeGreaterThan(0);
	});

	it("shows empty state when no sessions", () => {
		useUserSessionsSpy.mockReturnValue({
			data: { success: true, data: [] },
			isLoading: false,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUserSessions>);

		render(<UserSessions userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText(/no active sessions/i)).toBeDefined();
	});

	it("shows card header with title", () => {
		render(<UserSessions userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText("Active Sessions")).toBeDefined();
		expect(screen.getByText(/manage user's logged in devices/i)).toBeDefined();
	});
});
