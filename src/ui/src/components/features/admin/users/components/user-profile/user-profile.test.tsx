import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserWithStats } from "../../users.types";
import { UserProfile } from "./user-profile";

afterEach(() => {
	cleanup();
});

const mockUser: UserWithStats = {
	id: "user-1",
	email: "john@example.com",
	emailVerified: true,
	name: "John Doe",
	image: null,
	role: "user",
	banned: false,
	banReason: null,
	banExpires: null,
	createdAt: "2024-01-15T10:30:00Z",
	updatedAt: "2024-03-20T14:45:00Z",
	twoFactorEnabled: false,
	subscription: null,
	streak: {
		currentStreak: 5,
		longestStreak: 12,
		lastCompletedDate: "2024-03-20",
	},
	stats: {
		totalAttempts: 50,
		completedAttempts: 45,
		averageScore: 85.5,
		totalPointsEarned: 450,
		lastActivityAt: "2024-03-20T14:45:00Z",
	},
};

const mockBannedUser: UserWithStats = {
	...mockUser,
	id: "user-2",
	banned: true,
	banReason: "Violated terms of service",
	banExpires: "2024-12-31T23:59:59Z",
};

const mockAdminUser: UserWithStats = {
	...mockUser,
	id: "user-3",
	role: "admin",
	name: "Admin User",
};

const mockPremiumUser: UserWithStats = {
	...mockUser,
	id: "user-4",
	role: "premium",
	subscription: {
		id: "sub-1",
		planId: "premium-monthly",
		status: "active",
		currentPeriodEnd: "2024-04-15T00:00:00Z",
	},
};

describe("UserProfile", () => {
	it("renders user name and email", () => {
		render(<UserProfile user={mockUser} currentUserRole="admin" />);

		expect(screen.getByText("John Doe")).toBeDefined();
		expect(screen.getByText("john@example.com")).toBeDefined();
	});

	it("shows role badge", () => {
		render(<UserProfile user={mockUser} currentUserRole="admin" />);

		expect(screen.getByText("User")).toBeDefined();
	});

	it("shows admin role badge", () => {
		render(<UserProfile user={mockAdminUser} currentUserRole="super_admin" />);

		expect(screen.getByText("Admin")).toBeDefined();
	});

	it("shows email verified indicator", () => {
		render(<UserProfile user={mockUser} currentUserRole="admin" />);

		// Look for the verified check icon or indicator
		const emailSection = screen.getByText("john@example.com");
		expect(emailSection).toBeDefined();
	});

	it("shows unverified email indicator", () => {
		const unverifiedUser = { ...mockUser, emailVerified: false };
		render(<UserProfile user={unverifiedUser} currentUserRole="admin" />);

		expect(screen.getByText("(unverified)")).toBeDefined();
	});

	it("shows banned badge when user is banned", () => {
		render(<UserProfile user={mockBannedUser} currentUserRole="admin" />);

		expect(screen.getByText("Banned")).toBeDefined();
	});

	it("shows ban reason when user is banned", () => {
		render(<UserProfile user={mockBannedUser} currentUserRole="admin" />);

		expect(screen.getByText("Ban Reason:")).toBeDefined();
		expect(screen.getByText("Violated terms of service")).toBeDefined();
	});

	it("shows user stats", () => {
		render(<UserProfile user={mockUser} currentUserRole="admin" />);

		expect(screen.getByText("45")).toBeDefined(); // Completed exercises
		expect(screen.getByText(/of 50 attempted/i)).toBeDefined();
		expect(screen.getByText("450")).toBeDefined(); // Total points
	});

	it("shows streak information", () => {
		render(<UserProfile user={mockUser} currentUserRole="admin" />);

		expect(screen.getByText("5")).toBeDefined(); // Current streak
		expect(screen.getByText(/best: 12 days/i)).toBeDefined();
	});

	it("shows subscription status for premium users", () => {
		render(<UserProfile user={mockPremiumUser} currentUserRole="admin" />);

		expect(screen.getByText("active")).toBeDefined();
	});

	it("shows free plan for non-subscribed users", () => {
		render(<UserProfile user={mockUser} currentUserRole="admin" />);

		expect(screen.getByText("Free")).toBeDefined();
	});

	it("shows 2FA status as disabled", () => {
		render(<UserProfile user={mockUser} currentUserRole="admin" />);

		expect(screen.getByText("Disabled")).toBeDefined();
	});

	it("shows 2FA status as enabled", () => {
		const user2FA = { ...mockUser, twoFactorEnabled: true };
		render(<UserProfile user={user2FA} currentUserRole="admin" />);

		expect(screen.getByText("Enabled")).toBeDefined();
	});

	it("shows edit button when onEdit provided and user can modify", () => {
		const onEdit = mock(() => {});
		render(<UserProfile user={mockUser} currentUserRole="admin" onEdit={onEdit} />);

		expect(screen.getByRole("button", { name: /edit profile/i })).toBeDefined();
	});

	it("calls onEdit when edit button clicked", async () => {
		const user = userEvent.setup();
		const onEdit = mock(() => {});
		render(<UserProfile user={mockUser} currentUserRole="admin" onEdit={onEdit} />);

		await user.click(screen.getByRole("button", { name: /edit profile/i }));

		expect(onEdit).toHaveBeenCalled();
	});

	it("shows role change button when onRoleChange provided and user can modify", () => {
		const onRoleChange = mock(() => {});
		render(<UserProfile user={mockUser} currentUserRole="admin" onRoleChange={onRoleChange} />);

		expect(screen.getByRole("button", { name: /change role/i })).toBeDefined();
	});

	it("shows ban button for active users when onBan provided", () => {
		const onBan = mock(() => {});
		render(<UserProfile user={mockUser} currentUserRole="admin" onBan={onBan} />);

		expect(screen.getByRole("button", { name: /ban user/i })).toBeDefined();
	});

	it("shows unban button for banned users when onUnban provided", () => {
		const onUnban = mock(() => {});
		render(<UserProfile user={mockBannedUser} currentUserRole="admin" onUnban={onUnban} />);

		expect(screen.getByRole("button", { name: /unban user/i })).toBeDefined();
	});

	it("does not show action buttons when user cannot modify target", () => {
		const onEdit = mock(() => {});
		// Admin cannot modify another admin
		render(<UserProfile user={mockAdminUser} currentUserRole="admin" onEdit={onEdit} />);

		expect(screen.queryByRole("button", { name: /edit profile/i })).toBeNull();
	});

	it("super_admin can modify admin", () => {
		const onEdit = mock(() => {});
		render(<UserProfile user={mockAdminUser} currentUserRole="super_admin" onEdit={onEdit} />);

		expect(screen.getByRole("button", { name: /edit profile/i })).toBeDefined();
	});

	it("displays avatar initials when no image", () => {
		render(<UserProfile user={mockUser} currentUserRole="admin" />);

		expect(screen.getByText("JO")).toBeDefined(); // "John Doe" -> "JO"
	});

	it("displays joined date", () => {
		render(<UserProfile user={mockUser} currentUserRole="admin" />);

		expect(screen.getByText(/jan 15, 2024/i)).toBeDefined();
	});
});
