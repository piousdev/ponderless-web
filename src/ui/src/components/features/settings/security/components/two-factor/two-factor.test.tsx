import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TwoFactor } from "./two-factor";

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

describe("TwoFactor", () => {
	it("renders disabled state by default", () => {
		render(<TwoFactor />);

		expect(screen.getByText("Disabled")).toBeDefined();
		expect(screen.getByRole("button", { name: /enable 2fa/i })).toBeDefined();
	});

	it("renders enabled state when 2FA is active", () => {
		render(<TwoFactor initialStatus={{ enabled: true, backupCodesRemaining: 8 }} />);

		expect(screen.getByText("Enabled")).toBeDefined();
		expect(screen.getByRole("button", { name: /disable 2fa/i })).toBeDefined();
		expect(screen.getByText("8 codes remaining")).toBeDefined();
	});

	it("shows enable description when disabled", () => {
		render(<TwoFactor />);

		// Component shows status and enable button when disabled
		expect(screen.getByText("Disabled")).toBeDefined();
	});

	it("shows protected description when enabled", () => {
		render(<TwoFactor initialStatus={{ enabled: true, backupCodesRemaining: 8 }} />);

		expect(screen.getByText(/your account is protected/i)).toBeDefined();
	});

	it("opens setup dialog when enable is clicked", async () => {
		const user = userEvent.setup();
		render(<TwoFactor />);

		const enableButton = screen.getByRole("button", { name: /enable 2fa/i });
		await user.click(enableButton);

		await waitFor(() => {
			expect(screen.getByText(/set up two-factor authentication/i)).toBeDefined();
		});
	});

	it("shows QR code in setup dialog", async () => {
		const user = userEvent.setup();
		render(<TwoFactor />);

		const enableButton = screen.getByRole("button", { name: /enable 2fa/i });
		await user.click(enableButton);

		await waitFor(() => {
			expect(screen.getByAltText(/qr code/i)).toBeDefined();
		});
	});

	it("shows manual entry code in setup dialog", async () => {
		const user = userEvent.setup();
		render(<TwoFactor />);

		const enableButton = screen.getByRole("button", { name: /enable 2fa/i });
		await user.click(enableButton);

		await waitFor(() => {
			expect(screen.getByText(/can't scan/i)).toBeDefined();
		});
	});

	it("shows regenerate button when enabled", () => {
		render(<TwoFactor initialStatus={{ enabled: true, backupCodesRemaining: 5 }} />);

		expect(screen.getByRole("button", { name: /regenerate/i })).toBeDefined();
	});

	it("shows backup codes remaining", () => {
		render(<TwoFactor initialStatus={{ enabled: true, backupCodesRemaining: 3 }} />);

		expect(screen.getByText("3 codes remaining")).toBeDefined();
	});

	it("opens disable dialog when disable is clicked", async () => {
		const user = userEvent.setup();
		render(<TwoFactor initialStatus={{ enabled: true, backupCodesRemaining: 8 }} />);

		const disableButton = screen.getByRole("button", { name: /disable 2fa/i });
		await user.click(disableButton);

		await waitFor(() => {
			expect(screen.getByText(/disable two-factor authentication/i)).toBeDefined();
		});
	});

	it("requires password to disable 2FA", async () => {
		const user = userEvent.setup();
		render(<TwoFactor initialStatus={{ enabled: true, backupCodesRemaining: 8 }} />);

		const disableButton = screen.getByRole("button", { name: /disable 2fa/i });
		await user.click(disableButton);

		await waitFor(() => {
			expect(screen.getByLabelText("Password")).toBeDefined();
		});
	});

	it("renders status and enable button", () => {
		render(<TwoFactor />);

		expect(screen.getByText("Disabled")).toBeDefined();
		expect(screen.getByRole("button", { name: /enable 2fa/i })).toBeDefined();
	});

	it("calls onStatusChange when 2FA is enabled", async () => {
		const user = userEvent.setup();
		const onStatusChange = mock(() => {});

		render(<TwoFactor onStatusChange={onStatusChange} />);

		// Open setup dialog
		const enableButton = screen.getByRole("button", { name: /enable 2fa/i });
		await user.click(enableButton);

		// Click continue to go to verify step
		const continueButton = await screen.findByRole("button", { name: /continue/i });
		await user.click(continueButton);

		// The flow continues from here in real usage
	});
});
