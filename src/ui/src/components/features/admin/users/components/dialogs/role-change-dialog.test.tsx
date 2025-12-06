import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as hooks from "../../hooks";
import type { UserWithStats } from "../../users.types";
import { RoleChangeDialog } from "./role-change-dialog";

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

const mockAdminUser: UserWithStats = {
	...mockUser,
	id: "admin-1",
	role: "admin",
	name: "Admin User",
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

describe("RoleChangeDialog", () => {
	let useChangeUserRoleSpy: ReturnType<typeof spyOn>;
	const mutateMock = mock(() => {});

	beforeEach(() => {
		useChangeUserRoleSpy = spyOn(hooks, "useChangeUserRole").mockReturnValue({
			mutate: mutateMock,
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useChangeUserRole>);
	});

	afterEach(() => {
		useChangeUserRoleSpy.mockRestore();
		mutateMock.mockClear();
	});

	it("renders dialog with title", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText("Change User Role")).toBeDefined();
	});

	it("shows current role", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText("Current Role")).toBeDefined();
		// Use getAllByText since "User" appears in multiple places (current role label and select option)
		const userTexts = screen.getAllByText("User");
		expect(userTexts.length).toBeGreaterThan(0);
	});

	it("shows user name in description", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText(/change role for john doe/i)).toBeDefined();
	});

	it("shows email if user has no name", () => {
		const onOpenChange = mock(() => {});
		const userNoName = { ...mockUser, name: null };
		render(
			<RoleChangeDialog
				user={userNoName}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText(/change role for john@example.com/i)).toBeDefined();
	});

	it("shows reason textarea", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByLabelText(/reason \(required\)/i)).toBeDefined();
	});

	it("shows audit log notice", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText(/this will be recorded in the audit log/i)).toBeDefined();
	});

	it("calls onOpenChange when cancel button is clicked", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		await user.click(screen.getByRole("button", { name: /cancel/i }));

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it("disables submit when role is unchanged", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		const submitButton = screen.getByRole("button", { name: /change role/i });
		expect((submitButton as HTMLButtonElement).disabled).toBe(true);
	});

	it("has disabled submit button initially", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		// Submit button should be disabled because reason is empty and role unchanged
		const submitButton = screen.getByRole("button", { name: /change role/i });
		expect((submitButton as HTMLButtonElement).disabled).toBe(true);
	});

	it("shows loading state when mutation is pending", () => {
		const onOpenChange = mock(() => {});
		useChangeUserRoleSpy.mockReturnValue({
			mutate: mutateMock,
			isPending: true,
		} as unknown as ReturnType<typeof hooks.useChangeUserRole>);

		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		const submitButton = screen.getByRole("button", { name: /change role/i });
		expect((submitButton as HTMLButtonElement).disabled).toBe(true);
	});

	it("does not render when open is false", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={false}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.queryByText("Change User Role")).toBeNull();
	});

	it("shows role select with options", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByRole("combobox")).toBeDefined();
	});

	it("shows admin current role for admin user", () => {
		const onOpenChange = mock(() => {});
		render(
			<RoleChangeDialog
				user={mockAdminUser}
				currentUserRole="super_admin"
				open={true}
				onOpenChange={onOpenChange}
			/>,
			{ wrapper: createWrapper() }
		);

		// "Admin" appears multiple times (current role and select option)
		const adminTexts = screen.getAllByText("Admin");
		expect(adminTexts.length).toBeGreaterThan(0);
	});
});
