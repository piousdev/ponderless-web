import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as hooks from "../../hooks";
import type { UserWithStats } from "../../users.types";
import { BanUserDialog } from "./ban-user-dialog";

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

describe("BanUserDialog", () => {
	let useBanUserSpy: ReturnType<typeof spyOn>;
	let useConfirmBanUserSpy: ReturnType<typeof spyOn>;
	const banMutateMock = mock(() => {});
	const confirmBanMutateMock = mock(() => {});

	beforeEach(() => {
		useBanUserSpy = spyOn(hooks, "useBanUser").mockReturnValue({
			mutate: banMutateMock,
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useBanUser>);

		useConfirmBanUserSpy = spyOn(hooks, "useConfirmBanUser").mockReturnValue({
			mutate: confirmBanMutateMock,
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useConfirmBanUser>);
	});

	afterEach(() => {
		useBanUserSpy.mockRestore();
		useConfirmBanUserSpy.mockRestore();
		banMutateMock.mockClear();
		confirmBanMutateMock.mockClear();
	});

	it("renders dialog with title", () => {
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		// "Ban User" appears in both the title and the button
		const banUserTexts = screen.getAllByText("Ban User");
		expect(banUserTexts.length).toBeGreaterThan(0);
	});

	it("shows user name in description", () => {
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(screen.getByText(/ban john doe from the platform/i)).toBeDefined();
	});

	it("shows email if user has no name", () => {
		const onOpenChange = mock(() => {});
		const userNoName = { ...mockUser, name: null };
		render(<BanUserDialog user={userNoName} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(screen.getByText(/ban john@example.com from the platform/i)).toBeDefined();
	});

	it("shows reason textarea", () => {
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(screen.getByLabelText(/reason \(required\)/i)).toBeDefined();
	});

	it("shows permanent ban checkbox", () => {
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(screen.getByRole("checkbox", { name: /permanent ban/i })).toBeDefined();
	});

	it("shows visibility notice for reason", () => {
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(
			screen.getByText(/this will be visible to the user and recorded in audit logs/i)
		).toBeDefined();
	});

	it("calls onOpenChange when cancel button is clicked", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		await user.click(screen.getByRole("button", { name: /cancel/i }));

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it("disables submit when reason is empty", () => {
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const submitButton = screen.getByRole("button", { name: /ban user/i });
		expect((submitButton as HTMLButtonElement).disabled).toBe(true);
	});

	it("enables submit when reason is provided", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const reasonInput = screen.getByLabelText(/reason \(required\)/i);
		await user.type(reasonInput, "Violation of terms of service");

		const submitButton = screen.getByRole("button", { name: /ban user/i });
		expect((submitButton as HTMLButtonElement).disabled).toBe(false);
	});

	it("calls ban mutation when submitted", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const reasonInput = screen.getByLabelText(/reason \(required\)/i);
		await user.type(reasonInput, "Violation of terms of service");

		await user.click(screen.getByRole("button", { name: /ban user/i }));

		await waitFor(() => {
			expect(banMutateMock).toHaveBeenCalledWith(
				{
					userId: "user-1",
					data: { reason: "Violation of terms of service", permanent: false },
				},
				expect.anything()
			);
		});
	});

	it("calls ban mutation with permanent flag when checked", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const reasonInput = screen.getByLabelText(/reason \(required\)/i);
		await user.type(reasonInput, "Repeated violations");

		const permanentCheckbox = screen.getByRole("checkbox", { name: /permanent ban/i });
		await user.click(permanentCheckbox);

		await user.click(screen.getByRole("button", { name: /continue/i }));

		await waitFor(() => {
			expect(banMutateMock).toHaveBeenCalledWith(
				{
					userId: "user-1",
					data: { reason: "Repeated violations", permanent: true },
				},
				expect.anything()
			);
		});
	});

	it("shows warning when permanent ban is selected", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const permanentCheckbox = screen.getByRole("checkbox", { name: /permanent ban/i });
		await user.click(permanentCheckbox);

		expect(
			screen.getByText(/permanent bans require confirmation and will be logged for compliance/i)
		).toBeDefined();
	});

	it("changes button text to Continue when permanent is selected", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const reasonInput = screen.getByLabelText(/reason \(required\)/i);
		await user.type(reasonInput, "Test reason");

		const permanentCheckbox = screen.getByRole("checkbox", { name: /permanent ban/i });
		await user.click(permanentCheckbox);

		expect(screen.getByRole("button", { name: /continue/i })).toBeDefined();
	});

	it("shows loading state when mutation is pending", () => {
		const onOpenChange = mock(() => {});
		useBanUserSpy.mockReturnValue({
			mutate: banMutateMock,
			isPending: true,
		} as unknown as ReturnType<typeof hooks.useBanUser>);

		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const submitButton = screen.getByRole("button", { name: /ban user/i });
		expect((submitButton as HTMLButtonElement).disabled).toBe(true);
	});

	it("does not render when open is false", () => {
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={false} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(screen.queryByText("Ban User")).toBeNull();
	});

	it("shows temporary ban description by default", () => {
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		expect(screen.getByText(/temporary ban that can be lifted later/i)).toBeDefined();
	});

	it("shows permanent ban description when permanent is checked", async () => {
		const user = userEvent.setup();
		const onOpenChange = mock(() => {});
		render(<BanUserDialog user={mockUser} open={true} onOpenChange={onOpenChange} />, {
			wrapper: createWrapper(),
		});

		const permanentCheckbox = screen.getByRole("checkbox", { name: /permanent ban/i });
		await user.click(permanentCheckbox);

		expect(
			screen.getByText(/user will be permanently banned. requires confirmation/i)
		).toBeDefined();
	});
});
