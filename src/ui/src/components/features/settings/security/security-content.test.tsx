import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { SecurityContent } from "./security-content";

afterEach(() => {
	cleanup();
});

// Mock the API client
mock.module("@/lib/api", () => ({
	apiClient: {
		post: mock(() => Promise.resolve({})),
	},
}));

// Mock sonner toast
mock.module("sonner", () => ({
	toast: {
		success: mock(() => {}),
		error: mock(() => {}),
	},
}));

describe("SecurityContent", () => {
	it("renders password section", () => {
		render(<SecurityContent />);

		expect(screen.getByText("Password")).toBeDefined();
		expect(screen.getByText("Change or set your login password")).toBeDefined();
	});

	it("renders two-factor section", () => {
		render(<SecurityContent />);

		expect(screen.getByText("Two-Factor Auth")).toBeDefined();
		expect(screen.getByText("Authenticator app verification")).toBeDefined();
	});

	it("renders sessions section", () => {
		render(<SecurityContent />);

		expect(screen.getByText("Sessions")).toBeDefined();
		expect(screen.getByText("Devices currently signed in")).toBeDefined();
	});

	it("renders all three sections", () => {
		render(<SecurityContent />);

		// Check for section labels
		expect(screen.getByText("Password")).toBeDefined();
		expect(screen.getByText("Two-Factor Auth")).toBeDefined();
		expect(screen.getByText("Sessions")).toBeDefined();
	});

	it("accepts initial 2FA status", () => {
		render(<SecurityContent twoFactorStatus={{ enabled: true, backupCodesRemaining: 5 }} />);

		expect(screen.getByText("Enabled")).toBeDefined();
		expect(screen.getByText("5 codes remaining")).toBeDefined();
	});
});
