import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as hooks from "@/hooks";
import { PasswordForm, PasswordStrengthIndicator } from "./password-form";

afterEach(() => {
	cleanup();
});

// Mock the auth client
mock.module("@/lib/auth", () => ({
	authClient: {
		changePassword: mock(() => Promise.resolve({ data: {}, error: null })),
	},
}));

// Mock sonner toast
mock.module("sonner", () => ({
	toast: {
		success: mock(() => {}),
		error: mock(() => {}),
	},
}));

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

describe("PasswordStrengthIndicator", () => {
	it("returns null for empty password", () => {
		const { container } = render(<PasswordStrengthIndicator password="" />);
		expect(container.firstChild).toBeNull();
	});

	it("shows weak for short password", () => {
		render(<PasswordStrengthIndicator password="abc" />);
		expect(screen.getByText("Weak")).toBeDefined();
	});

	it("shows fair for medium password", () => {
		render(<PasswordStrengthIndicator password="Abcd1234" />);
		expect(screen.getByText("Fair")).toBeDefined();
	});

	it("shows good for better password", () => {
		// Good requires score of 5: 14+ chars (1) + 20+ chars (1) + lowercase (1) + uppercase (1) + number (1) = 5
		// Password needs to be 20+ chars to get both length bonuses
		render(<PasswordStrengthIndicator password="Abcd12345678901234567890" />);
		expect(screen.getByText("Good")).toBeDefined();
	});

	it("shows strong for complex password", () => {
		// Strong requires score > 5: all criteria above + special chars (1) = 6
		render(<PasswordStrengthIndicator password="Abcd12345678901234567890!@" />);
		expect(screen.getByText("Strong")).toBeDefined();
	});
});

describe("PasswordForm - Loading State", () => {
	it("shows skeleton when hasPassword is undefined", () => {
		const { container } = render(<PasswordForm hasPassword={undefined} />, {
			wrapper: createWrapper(),
		});

		// Should show skeleton loaders
		const skeletons = container.querySelectorAll(".animate-pulse");
		expect(skeletons.length).toBeGreaterThan(0);
	});
});

describe("PasswordForm - Change Password Mode (hasPassword=true)", () => {
	it("renders all password fields including current password", () => {
		render(<PasswordForm hasPassword={true} />, { wrapper: createWrapper() });

		expect(screen.getByPlaceholderText("Enter your current password")).toBeDefined();
		expect(screen.getByPlaceholderText("Enter your new password")).toBeDefined();
		expect(screen.getByPlaceholderText("Confirm your new password")).toBeDefined();
	});

	it("renders update button", () => {
		render(<PasswordForm hasPassword={true} />, { wrapper: createWrapper() });

		expect(screen.getByRole("button", { name: /update password/i })).toBeDefined();
	});

	it("validates current password is required", async () => {
		const user = userEvent.setup();
		render(<PasswordForm hasPassword={true} />, { wrapper: createWrapper() });

		const submitButton = screen.getByRole("button", { name: /update password/i });
		await user.click(submitButton);

		await waitFor(() => {
			expect(screen.getByText(/current password is required/i)).toBeDefined();
		});
	});

	it("validates new password minimum length", async () => {
		const user = userEvent.setup();
		render(<PasswordForm hasPassword={true} />, { wrapper: createWrapper() });

		const currentPasswordInput = screen.getByPlaceholderText("Enter your current password");
		const newPasswordInput = screen.getByPlaceholderText("Enter your new password");

		await user.type(currentPasswordInput, "oldpassword");
		await user.type(newPasswordInput, "short");

		const submitButton = screen.getByRole("button", { name: /update password/i });
		await user.click(submitButton);

		await waitFor(() => {
			expect(screen.getByText(/password must be at least 14 characters/i)).toBeDefined();
		});
	});

	it("validates passwords match", async () => {
		const user = userEvent.setup();
		render(<PasswordForm hasPassword={true} />, { wrapper: createWrapper() });

		const currentPasswordInput = screen.getByPlaceholderText("Enter your current password");
		const newPasswordInput = screen.getByPlaceholderText("Enter your new password");
		const confirmPasswordInput = screen.getByPlaceholderText("Confirm your new password");

		await user.type(currentPasswordInput, "oldpassword");
		await user.type(newPasswordInput, "NewPassword12345");
		await user.type(confirmPasswordInput, "DifferentPassword123");

		const submitButton = screen.getByRole("button", { name: /update password/i });
		await user.click(submitButton);

		await waitFor(() => {
			expect(screen.getByText(/passwords don't match/i)).toBeDefined();
		});
	});

	it("has password visibility toggles", () => {
		render(<PasswordForm hasPassword={true} />, { wrapper: createWrapper() });

		// There are 4 buttons total: 3 visibility toggles + 1 submit button
		const allButtons = screen.getAllByRole("button");
		const toggleButtons = allButtons.filter((btn) => !btn.textContent?.includes("Update"));
		expect(toggleButtons.length).toBe(3);
	});

	it("toggles password visibility", async () => {
		const user = userEvent.setup();
		const { container } = render(<PasswordForm hasPassword={true} />, { wrapper: createWrapper() });

		const currentPasswordInput = screen.getByPlaceholderText("Enter your current password");
		expect(currentPasswordInput.getAttribute("type")).toBe("password");

		const allButtons = container.querySelectorAll("button[type='button']");
		const toggleButton = allButtons[0];

		expect(toggleButton).toBeDefined();
		if (!toggleButton) throw new Error("Toggle button not found");
		await user.click(toggleButton);

		await waitFor(() => {
			expect(currentPasswordInput.getAttribute("type")).toBe("text");
		});
	});

	it("shows strength indicator when typing new password", async () => {
		const user = userEvent.setup();
		render(<PasswordForm hasPassword={true} />, { wrapper: createWrapper() });

		const newPasswordInput = screen.getByPlaceholderText("Enter your new password");
		await user.type(newPasswordInput, "Test");

		await waitFor(() => {
			expect(screen.getByText(/password strength/i)).toBeDefined();
		});
	});

	it("renders password requirements description", () => {
		render(<PasswordForm hasPassword={true} />, { wrapper: createWrapper() });

		expect(screen.getByText(/at least 14 characters with uppercase/i)).toBeDefined();
	});
});

describe("PasswordForm - Set Password Mode (hasPassword=false)", () => {
	let useSetPasswordSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		useSetPasswordSpy = spyOn(hooks, "useSetPassword").mockReturnValue({
			mutateAsync: mock(() => Promise.resolve({ success: true, message: "ok" })),
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useSetPassword>);
	});

	afterEach(() => {
		useSetPasswordSpy.mockRestore();
	});

	it("renders without current password field", () => {
		render(<PasswordForm hasPassword={false} />, { wrapper: createWrapper() });

		// Should NOT have current password field
		expect(screen.queryByPlaceholderText("Enter your current password")).toBeNull();

		// Should have new password and confirm fields
		expect(screen.getByPlaceholderText("Enter your password")).toBeDefined();
		expect(screen.getByPlaceholderText("Confirm your password")).toBeDefined();
	});

	it("shows explanation text for OAuth users", () => {
		render(<PasswordForm hasPassword={false} />, { wrapper: createWrapper() });

		expect(screen.getByText(/signed up using a social account/i)).toBeDefined();
	});

	it("renders set password button", () => {
		render(<PasswordForm hasPassword={false} />, { wrapper: createWrapper() });

		expect(screen.getByRole("button", { name: /set password/i })).toBeDefined();
	});

	it("validates new password minimum length", async () => {
		const user = userEvent.setup();
		render(<PasswordForm hasPassword={false} />, { wrapper: createWrapper() });

		const newPasswordInput = screen.getByPlaceholderText("Enter your password");
		await user.type(newPasswordInput, "short");

		const submitButton = screen.getByRole("button", { name: /set password/i });
		await user.click(submitButton);

		await waitFor(() => {
			expect(screen.getByText(/password must be at least 14 characters/i)).toBeDefined();
		});
	});

	it("validates passwords match", async () => {
		const user = userEvent.setup();
		render(<PasswordForm hasPassword={false} />, { wrapper: createWrapper() });

		const newPasswordInput = screen.getByPlaceholderText("Enter your password");
		const confirmPasswordInput = screen.getByPlaceholderText("Confirm your password");

		await user.type(newPasswordInput, "NewPassword12345");
		await user.type(confirmPasswordInput, "DifferentPassword123");

		const submitButton = screen.getByRole("button", { name: /set password/i });
		await user.click(submitButton);

		await waitFor(() => {
			expect(screen.getByText(/passwords don't match/i)).toBeDefined();
		});
	});

	it("has only 2 password visibility toggles", () => {
		render(<PasswordForm hasPassword={false} />, { wrapper: createWrapper() });

		// There should be 3 buttons: 2 visibility toggles + 1 submit button
		const allButtons = screen.getAllByRole("button");
		const toggleButtons = allButtons.filter(
			(btn) => !btn.textContent?.toLowerCase().includes("set password")
		);
		expect(toggleButtons.length).toBe(2);
	});

	it("shows strength indicator when typing password", async () => {
		const user = userEvent.setup();
		render(<PasswordForm hasPassword={false} />, { wrapper: createWrapper() });

		const newPasswordInput = screen.getByPlaceholderText("Enter your password");
		await user.type(newPasswordInput, "Test");

		await waitFor(() => {
			expect(screen.getByText(/password strength/i)).toBeDefined();
		});
	});

	it("renders password requirements description", () => {
		render(<PasswordForm hasPassword={false} />, { wrapper: createWrapper() });

		expect(screen.getByText(/at least 14 characters with uppercase/i)).toBeDefined();
	});

	it("calls useSetPassword mutation on valid submission", async () => {
		const user = userEvent.setup();
		const mockMutateAsync = mock(() => Promise.resolve({ success: true, message: "ok" }));
		useSetPasswordSpy.mockReturnValue({
			mutateAsync: mockMutateAsync,
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useSetPassword>);

		render(<PasswordForm hasPassword={false} />, { wrapper: createWrapper() });

		const newPasswordInput = screen.getByPlaceholderText("Enter your password");
		const confirmPasswordInput = screen.getByPlaceholderText("Confirm your password");

		await user.type(newPasswordInput, "ValidPassword123!");
		await user.type(confirmPasswordInput, "ValidPassword123!");

		const submitButton = screen.getByRole("button", { name: /set password/i });
		await user.click(submitButton);

		await waitFor(() => {
			expect(mockMutateAsync).toHaveBeenCalledWith({
				newPassword: "ValidPassword123!",
				confirmPassword: "ValidPassword123!",
			});
		});
	});

	it("calls onSuccess callback after successful password set", async () => {
		const user = userEvent.setup();
		const onSuccess = mock(() => {});
		const mockMutateAsync = mock(() => Promise.resolve({ success: true, message: "ok" }));
		useSetPasswordSpy.mockReturnValue({
			mutateAsync: mockMutateAsync,
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useSetPassword>);

		render(<PasswordForm hasPassword={false} onSuccess={onSuccess} />, {
			wrapper: createWrapper(),
		});

		const newPasswordInput = screen.getByPlaceholderText("Enter your password");
		const confirmPasswordInput = screen.getByPlaceholderText("Confirm your password");

		await user.type(newPasswordInput, "ValidPassword123!");
		await user.type(confirmPasswordInput, "ValidPassword123!");

		const submitButton = screen.getByRole("button", { name: /set password/i });
		await user.click(submitButton);

		await waitFor(() => {
			expect(onSuccess).toHaveBeenCalled();
		});
	});
});
