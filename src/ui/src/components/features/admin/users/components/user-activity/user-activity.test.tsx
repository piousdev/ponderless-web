import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import * as hooks from "../../hooks";
import type { UserActivityItem, UserActivityResponse } from "../../users.types";
import { UserActivity } from "./user-activity";

afterEach(() => {
	cleanup();
});

const mockActivities: readonly UserActivityItem[] = [
	{
		id: "activity-1",
		type: "login",
		description: "Logged in from Chrome on macOS",
		metadata: {},
		createdAt: new Date().toISOString(),
	},
	{
		id: "activity-2",
		type: "exercise_completed",
		description: "Completed exercise: Confirmation Bias Basics",
		metadata: { exerciseId: "ex-1", score: 85 },
		createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
	},
	{
		id: "activity-3",
		type: "settings_changed",
		description: "Updated notification preferences",
		metadata: {},
		createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
	},
];

const mockActivityResponse: UserActivityResponse = {
	success: true,
	data: mockActivities,
	pagination: {
		hasMore: true,
		page: 1,
		limit: 20,
	},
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

describe("UserActivity", () => {
	let useUserActivitySpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		useUserActivitySpy = spyOn(hooks, "useUserActivity").mockReturnValue({
			data: mockActivityResponse,
			isLoading: false,
			isFetching: false,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUserActivity>);
	});

	afterEach(() => {
		useUserActivitySpy.mockRestore();
	});

	it("renders activity list", () => {
		render(<UserActivity userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText("Recent Activity")).toBeDefined();
	});

	it("shows activity descriptions", () => {
		render(<UserActivity userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText("Logged in from Chrome on macOS")).toBeDefined();
		expect(screen.getByText("Completed exercise: Confirmation Bias Basics")).toBeDefined();
		expect(screen.getByText("Updated notification preferences")).toBeDefined();
	});

	it("shows relative time for activities", () => {
		render(<UserActivity userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText("Just now")).toBeDefined();
		// Time is displayed in short format like "2h ago"
		expect(screen.getByText(/\dh ago/i)).toBeDefined();
	});

	it("shows load more button when hasMore is true", () => {
		render(<UserActivity userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByRole("button", { name: /load more/i })).toBeDefined();
	});

	it("does not show load more button when hasMore is false", () => {
		useUserActivitySpy.mockReturnValue({
			data: {
				...mockActivityResponse,
				pagination: { ...mockActivityResponse.pagination, hasMore: false },
			},
			isLoading: false,
			isFetching: false,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUserActivity>);

		render(<UserActivity userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.queryByRole("button", { name: /load more/i })).toBeNull();
	});

	it("shows loading state", () => {
		useUserActivitySpy.mockReturnValue({
			data: undefined,
			isLoading: true,
			isFetching: false,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUserActivity>);

		render(<UserActivity userId="user-1" />, { wrapper: createWrapper() });

		const skeletons = document.querySelectorAll(".animate-pulse");
		expect(skeletons.length).toBeGreaterThan(0);
	});

	it("shows empty state when no activities", () => {
		useUserActivitySpy.mockReturnValue({
			data: {
				success: true,
				data: [],
				pagination: { hasMore: false, page: 1, limit: 20 },
			},
			isLoading: false,
			isFetching: false,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUserActivity>);

		render(<UserActivity userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText(/no activity recorded/i)).toBeDefined();
	});

	it("shows loading indicator on load more button when fetching", () => {
		useUserActivitySpy.mockReturnValue({
			data: mockActivityResponse,
			isLoading: false,
			isFetching: true,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUserActivity>);

		render(<UserActivity userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText(/loading.../i)).toBeDefined();
	});

	it("shows card header with description", () => {
		render(<UserActivity userId="user-1" />, { wrapper: createWrapper() });

		expect(screen.getByText("Recent Activity")).toBeDefined();
		expect(screen.getByText(/user's recent actions and events/i)).toBeDefined();
	});
});
