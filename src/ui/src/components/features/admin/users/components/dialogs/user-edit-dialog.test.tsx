import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as hooks from "../../hooks";
import type { UserWithStats } from "../../users.types";
import { UserEditDialog } from "./user-edit-dialog";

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

describe("UserEditDialog", () => {
	let useUpdateUserSpy: ReturnType<typeof spyOn>;
	const mutateMock = mock(() => {});

	beforeEach(() => {
		useUpdateUserSpy = spyOn(hooks, "useUpdateUser").mockReturnValue({
			mutate: mutateMock,
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useUpdateUser>);
	});

	afterEach(() => {
		useUpdateUserSpy.mockRestore();
		mutateMock.mockClear();
	});

	it("renders dialog with user data", () => {
		const onOpenChange = mock(() => {});
		render(<UserEditDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(screen.getByText("Edit User Profile")).toBeDefined();
		expect(screen.getByDisplayValue("John Doe")).toBeDefined();
		expect(screen.getByDisplayValue("john@example.com")).toBeDefined();
	});

	it("shows email verified checkbox checked when email is verified", () => {
		const onOpenChange = mock(() => {});
		render(<UserEditDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const checkbox = screen.getByRole("checkbox", { name: /email verified/i });
		expect(checkbox).toBeDefined();
		expect((checkbox as HTMLInputElement).getAttribute("data-state")).toBe("checked");
	});

	it("shows email verified checkbox unchecked when email is not verified", () => {
		const onOpenChange = mock(() => {});
		const unverifiedUser = { ...mockUser, emailVerified: false };
		render(<UserEditDialog user={unverifiedUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const checkbox = screen.getByRole("checkbox", { name: /email verified/i });
		expect((checkbox as HTMLInputElement).getAttribute("data-state")).toBe("unchecked");
	});

	it("calls onOpenChange when cancel button is clicked", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<UserEditDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		await user.click(screen.getByRole("button", { name: /cancel/i }));

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it("does not call mutate when no changes made", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<UserEditDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		await user.click(screen.getByRole("button", { name: /save changes/i }));

		await waitFor(() => {
			expect(onOpenChange).toHaveBeenCalledWith(false);
		});
		expect(mutateMock).not.toHaveBeenCalled();
	});

	it("calls mutate with changed name", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<UserEditDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const nameInput = screen.getByLabelText(/name/i);
		await user.clear(nameInput);
		await user.type(nameInput, "Jane Doe");

		await user.click(screen.getByRole("button", { name: /save changes/i }));

		await waitFor(() => {
			expect(mutateMock).toHaveBeenCalledWith(
				{ userId: "user-1", data: { name: "Jane Doe" } },
				expect.anything()
			);
		});
	});

	it("calls mutate with changed email", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<UserEditDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		// Use exact label text to avoid matching "Email verified" checkbox
		const emailInput = screen.getByLabelText("Email");
		await user.clear(emailInput);
		await user.type(emailInput, "jane@example.com");

		await user.click(screen.getByRole("button", { name: /save changes/i }));

		await waitFor(() => {
			expect(mutateMock).toHaveBeenCalledWith(
				{ userId: "user-1", data: { email: "jane@example.com" } },
				expect.anything()
			);
		});
	});

	it("shows loading state when mutation is pending", () => {
		const onOpenChange = mock(() => {});
		useUpdateUserSpy.mockReturnValue({
			mutate: mutateMock,
			isPending: true,
		} as unknown as ReturnType<typeof hooks.useUpdateUser>);

		render(<UserEditDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const saveButton = screen.getByRole("button", { name: /save changes/i });
		expect((saveButton as HTMLButtonElement).disabled).toBe(true);
	});

	it("shows dialog description", () => {
		const onOpenChange = mock(() => {});
		render(<UserEditDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(screen.getByText(/update user's profile information/i)).toBeDefined();
	});

	it("does not render when open is false", () => {
		const onOpenChange = mock(() => {});
		render(<UserEditDialog user={mockUser} open={false} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(screen.queryByText("Edit User Profile")).toBeNull();
	});
});
