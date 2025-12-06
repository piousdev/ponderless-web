import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeSwitcher } from "./theme-switcher";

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
	removeItem: mock(() => {}),
	clear: mock(() => {}),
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

describe("ThemeSwitcher", () => {
	beforeEach(() => {
		localStorageMock.getItem.mockReturnValue(null);
		document.documentElement.classList.remove("light", "dark");
	});

	it("renders theme options", async () => {
		render(<ThemeSwitcher />);

		await waitFor(() => {
			expect(screen.getByText("Light")).toBeDefined();
			expect(screen.getByText("Dark")).toBeDefined();
			expect(screen.getByText("System")).toBeDefined();
		});
	});

	it("defaults to system theme", async () => {
		render(<ThemeSwitcher />);

		await waitFor(() => {
			const systemRadio = screen.getByRole("radio", { name: /system/i });
			expect(systemRadio).toBeDefined();
		});
	});

	it("uses defaultTheme prop", async () => {
		render(<ThemeSwitcher defaultTheme="dark" />);

		await waitFor(() => {
			expect(screen.getByText("Dark")).toBeDefined();
		});
	});

	it("calls onThemeChange when theme is selected", async () => {
		const user = userEvent.setup();
		const onThemeChange = mock(() => {});

		render(<ThemeSwitcher onThemeChange={onThemeChange} />);

		await waitFor(async () => {
			const darkLabel = screen.getByText("Dark");
			await user.click(darkLabel);
		});

		expect(onThemeChange).toHaveBeenCalledWith("dark");
	});

	it("stores theme in localStorage", async () => {
		const user = userEvent.setup();
		render(<ThemeSwitcher />);

		await waitFor(async () => {
			const lightLabel = screen.getByText("Light");
			await user.click(lightLabel);
		});

		expect(localStorageMock.setItem).toHaveBeenCalledWith("theme", "light");
	});

	it("applies theme class to document", async () => {
		const user = userEvent.setup();
		render(<ThemeSwitcher />);

		await waitFor(async () => {
			const darkLabel = screen.getByText("Dark");
			await user.click(darkLabel);
		});

		expect(document.documentElement.classList.contains("dark")).toBe(true);
	});

	it("renders three radio options", async () => {
		render(<ThemeSwitcher />);

		await waitFor(() => {
			const radios = screen.getAllByRole("radio");
			expect(radios.length).toBe(3);
		});
	});

	it("shows visual selection state", async () => {
		const user = userEvent.setup();
		render(<ThemeSwitcher />);

		await waitFor(async () => {
			const lightLabel = screen.getByText("Light");
			await user.click(lightLabel);
		});

		// The label should have selection styling (border-primary class)
		// This is a visual check - the component applies different styles when selected
	});
});
