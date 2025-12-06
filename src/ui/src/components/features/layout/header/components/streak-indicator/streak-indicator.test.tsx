import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ProtectionInfo, StreakData, StreakResponse } from "@/lib/api";

// Track mock state
let mockStreakData: StreakResponse | null = null;

// Mock hooks before importing component
mock.module("@/hooks", () => ({
	useStreak: ({ initialData }: { initialData?: StreakResponse } = {}) => ({
		data: initialData ?? mockStreakData,
		isLoading: false,
	}),
}));

// Import after mocking
import { StreakIndicator } from "./streak-indicator";

afterEach(() => {
	cleanup();
	mockStreakData = null;
});

const createMockStreak = (
	overrides: Partial<StreakData> = {},
	protectionOverrides: Partial<ProtectionInfo> = {}
): StreakResponse => ({
	success: true,
	streak: {
		current: 5,
		status: "active",
		startDate: "2024-01-01",
		lastCompletedDate: new Date().toISOString().split("T")[0] ?? null,
		longest: 10,
		longestStartDate: "2023-12-01",
		longestEndDate: "2023-12-10",
		totalDaysCompleted: 50,
		...overrides,
	},
	protection: {
		hasStreakProtection: false,
		freezeTokensAvailable: 0,
		freezeTokensEarnedTotal: 0,
		freezeTokensUsedTotal: 0,
		lastFreezeUsedAt: null,
		graceDaysRemaining: 0,
		graceDayUsedAt: null,
		...protectionOverrides,
	},
});

describe("StreakIndicator", () => {
	it("renders streak count", () => {
		render(<StreakIndicator initialData={createMockStreak({ current: 7 })} />);
		expect(screen.getByText("7")).toBeDefined();
	});

	it("renders nothing when no streak data", () => {
		const { container } = render(<StreakIndicator />);
		// Should render the QueryProvider wrapper but inner content returns null
		expect(container.querySelector("button")).toBeNull();
	});

	it("shows active badge for active streak", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak({ status: "active" })} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("Active")).toBeDefined();
	});

	it("shows at risk badge and warning styling for at-risk streak", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak({ status: "at_risk" })} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("At Risk")).toBeDefined();
		expect(screen.getByText(/Complete today's exercise to keep your streak/)).toBeDefined();
	});

	it("shows broken badge for broken streak", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak({ status: "broken", current: 0 })} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("Broken")).toBeDefined();
	});

	it("shows longest streak when it exceeds current", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak({ current: 5, longest: 15 })} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText(/Longest streak:/)).toBeDefined();
		expect(screen.getByText("15 days")).toBeDefined();
	});

	it("does not show longest streak when equal to current", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak({ current: 5, longest: 5 })} />);

		await user.click(screen.getByRole("button"));

		expect(screen.queryByText(/Longest streak:/)).toBeNull();
	});

	it("shows freeze tokens count", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak({}, { freezeTokensAvailable: 3 })} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("Freeze Tokens")).toBeDefined();
		expect(screen.getByText("3")).toBeDefined();
	});

	it("shows freeze token explanation when tokens available", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak({}, { freezeTokensAvailable: 2 })} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText(/Protects your streak if you miss a day/)).toBeDefined();
	});

	it("uses singular 'day' for 1-day streak", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak({ current: 1 })} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("day in a row")).toBeDefined();
	});

	it("uses plural 'days' for multi-day streak", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak({ current: 5 })} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("days in a row")).toBeDefined();
	});

	it("opens popover on click", async () => {
		const user = userEvent.setup();
		render(<StreakIndicator initialData={createMockStreak()} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("Your Streak")).toBeDefined();
	});
});
