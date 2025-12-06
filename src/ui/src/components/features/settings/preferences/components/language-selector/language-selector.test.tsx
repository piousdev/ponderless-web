import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { LanguageSelector } from "./language-selector";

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

describe("LanguageSelector", () => {
	it("renders select dropdown", () => {
		render(<LanguageSelector />);

		expect(screen.getByRole("combobox")).toBeDefined();
	});

	it("defaults to English", () => {
		render(<LanguageSelector />);

		// Check that English is shown as the selected value
		const combobox = screen.getByRole("combobox");
		expect(combobox.textContent).toContain("English");
	});

	it("shows disabled state with only English available", () => {
		render(<LanguageSelector />);

		const combobox = screen.getByRole("combobox");
		// Radix uses data-disabled attribute (empty string means disabled)
		expect(combobox.hasAttribute("data-disabled")).toBe(true);
		expect(combobox.hasAttribute("disabled")).toBe(true);
	});

	it("shows native language name in parentheses", () => {
		render(<LanguageSelector />);

		// Default is English, which shows (English)
		expect(screen.getByText(/\(english\)/i)).toBeDefined();
	});

	it("renders info alert explaining why disabled", () => {
		render(<LanguageSelector />);

		expect(screen.getByText(/available only in english/i)).toBeDefined();
	});

	it("mentions coming soon languages", () => {
		render(<LanguageSelector />);

		expect(screen.getByText(/nederlands/i)).toBeDefined();
		expect(screen.getByText(/français/i)).toBeDefined();
		expect(screen.getByText(/deutsch/i)).toBeDefined();
		expect(screen.getByText(/español/i)).toBeDefined();
	});

	it("renders info icon in alert", () => {
		render(<LanguageSelector />);

		const alert = screen.getByRole("alert");
		expect(alert.querySelector("svg")).toBeDefined();
	});
});
