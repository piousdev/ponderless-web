import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Notification } from "@/lib/api";

// Track mock state
let mockUnreadCount = 0;
let mockNotifications: Notification[] = [];
let mockMarkReadFn = mock(() => {});
let mockMarkAllReadFn = mock(() => {});

// Mock hooks before importing component
mock.module("@/hooks", () => ({
	useUnreadCount: ({ initialData }: { initialData?: { count: number } } = {}) => ({
		data: initialData ?? { count: mockUnreadCount },
		isLoading: false,
	}),
	useNotifications: ({
		initialData,
	}: {
		initialData?: { notifications: Notification[] };
	} = {}) => ({
		data: initialData ?? {
			notifications: mockNotifications,
			pagination: { page: 1, limit: 10, total: mockNotifications.length, hasMore: false },
		},
		isLoading: false,
	}),
	useMarkNotificationRead: () => ({
		mutate: mockMarkReadFn,
		isPending: false,
	}),
	useMarkAllNotificationsRead: () => ({
		mutate: mockMarkAllReadFn,
		isPending: false,
	}),
}));

// Import after mocking
import { NotificationBell } from "./notification-bell";

afterEach(() => {
	cleanup();
	mockUnreadCount = 0;
	mockNotifications = [];
	mockMarkReadFn = mock(() => {});
	mockMarkAllReadFn = mock(() => {});
});

const createMockNotification = (overrides: Partial<Notification> = {}): Notification => ({
	id: "1",
	type: "achievement_earned",
	title: "Test Notification",
	message: "This is a test notification message",
	data: null,
	priority: "medium",
	readAt: null,
	createdAt: new Date().toISOString(),
	...overrides,
});

describe("NotificationBell", () => {
	it("renders the bell icon", () => {
		render(<NotificationBell />);
		expect(screen.getByRole("button")).toBeDefined();
	});

	it("shows unread count badge when there are unread notifications", () => {
		render(<NotificationBell initialUnreadCount={5} />);
		expect(screen.getByText("5")).toBeDefined();
	});

	it("does not show badge when count is 0", () => {
		render(<NotificationBell initialUnreadCount={0} />);
		expect(screen.queryByText("0")).toBeNull();
	});

	it("shows 99+ when unread count exceeds 99", () => {
		render(<NotificationBell initialUnreadCount={150} />);
		expect(screen.getByText("99+")).toBeDefined();
	});

	it("has accessible label for screen readers", () => {
		render(<NotificationBell initialUnreadCount={3} />);
		expect(screen.getByText("3 unread notifications")).toBeDefined();
	});

	it("has accessible label when no unread notifications", () => {
		render(<NotificationBell initialUnreadCount={0} />);
		expect(screen.getByText("Notifications")).toBeDefined();
	});

	it("opens popover on click", async () => {
		const user = userEvent.setup();
		render(<NotificationBell />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("Notifications", { selector: "h4" })).toBeDefined();
	});

	it("shows empty state when no notifications", async () => {
		const user = userEvent.setup();
		render(<NotificationBell initialNotifications={[]} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("No notifications yet")).toBeDefined();
	});

	it("displays notification items when present", async () => {
		const user = userEvent.setup();
		const notifications: Notification[] = [
			createMockNotification({ id: "1", title: "Achievement Unlocked!" }),
			createMockNotification({ id: "2", title: "Streak at Risk", type: "streak_at_risk" }),
		];

		render(<NotificationBell initialNotifications={notifications} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("Achievement Unlocked!")).toBeDefined();
		expect(screen.getByText("Streak at Risk")).toBeDefined();
	});

	it("shows mark all read button when there are unread notifications", async () => {
		const user = userEvent.setup();
		const notifications: Notification[] = [createMockNotification({ readAt: null })];

		render(<NotificationBell initialUnreadCount={1} initialNotifications={notifications} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("Mark all read")).toBeDefined();
	});

	it("shows view all link when there are notifications", async () => {
		const user = userEvent.setup();
		const notifications: Notification[] = [createMockNotification()];

		render(<NotificationBell initialNotifications={notifications} />);

		await user.click(screen.getByRole("button"));

		expect(screen.getByText("View all notifications")).toBeDefined();
	});
});
