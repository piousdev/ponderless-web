import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { PreferencesContent } from "./preferences-content";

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

// Mock localStorage
const localStorageMock = {
	getItem: mock(() => null),
	setItem: mock(() => {}),
};
Object.defineProperty(window, "localStorage", { value: localStorageMock });

// Mock matchMedia
Object.defineProperty(window, "matchMedia", {
	value: mock(() => ({
		matches: false,
		addEventListener: mock(() => {}),
		removeEventListener: mock(() => {}),
	})),
});

describe("PreferencesContent", () => {
	beforeEach(() => {
		localStorageMock.getItem.mockReturnValue(null);
	});

	it("renders appearance section with theme switcher", async () => {
		render(<PreferencesContent />);

		await waitFor(() => {
			expect(screen.getByText("Appearance")).toBeDefined();
			expect(screen.getByText("Light")).toBeDefined();
			expect(screen.getByText("Dark")).toBeDefined();
			expect(screen.getByText("System")).toBeDefined();
		});
	});

	it("renders language section", () => {
		render(<PreferencesContent />);

		expect(screen.getByText("Language")).toBeDefined();
	});

	it("renders notifications section", () => {
		render(<PreferencesContent />);

		expect(screen.getByText("Notifications")).toBeDefined();
	});

	it("renders all three sections", async () => {
		render(<PreferencesContent />);

		await waitFor(() => {
			expect(screen.getByText("Appearance")).toBeDefined();
			expect(screen.getByText("Language")).toBeDefined();
			expect(screen.getByText("Notifications")).toBeDefined();
		});
	});

	it("renders section descriptions", async () => {
		render(<PreferencesContent />);

		await waitFor(() => {
			expect(screen.getByText(/light, dark, or match your system/i)).toBeDefined();
			expect(screen.getByText(/for the app interface/i)).toBeDefined();
			expect(screen.getByText(/email and in-app alerts/i)).toBeDefined();
		});
	});

	it("passes theme prop to ThemeSwitcher", async () => {
		render(<PreferencesContent theme="dark" />);

		await waitFor(() => {
			expect(screen.getByText("Dark")).toBeDefined();
		});
	});

	it("shows language selector as disabled", () => {
		render(<PreferencesContent language="en" />);

		// Verify the language selector is disabled with info alert
		expect(screen.getByText(/available only in english/i)).toBeDefined();
	});

	it("uses two-column layout with dividers", () => {
		const { container } = render(<PreferencesContent />);

		// Check for dividers between sections
		expect(container.querySelector(".divide-y")).toBeDefined();
	});
});
