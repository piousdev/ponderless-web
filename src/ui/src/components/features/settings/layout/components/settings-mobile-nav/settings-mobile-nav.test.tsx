import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { SettingsMobileNav } from "./settings-mobile-nav";

afterEach(() => {
	cleanup();
});

describe("SettingsMobileNav", () => {
	it("renders all navigation items", () => {
		render(<SettingsMobileNav pathname="/settings/profile" />);

		expect(screen.getByText("Profile")).toBeDefined();
		expect(screen.getByText("Security")).toBeDefined();
		expect(screen.getByText("Preferences")).toBeDefined();
		expect(screen.getByText("Account")).toBeDefined();
	});

	it("marks current page as active", () => {
		render(<SettingsMobileNav pathname="/settings/security" />);

		const securityLink = screen.getByRole("link", { name: "Security" });
		expect(securityLink.getAttribute("aria-current")).toBe("page");
	});

	it("does not mark other pages as active", () => {
		render(<SettingsMobileNav pathname="/settings/security" />);

		const profileLink = screen.getByRole("link", { name: "Profile" });
		expect(profileLink.getAttribute("aria-current")).toBeNull();
	});

	it("renders navigation landmark", () => {
		render(<SettingsMobileNav pathname="/settings/profile" />);

		expect(screen.getByRole("navigation", { name: "Settings navigation" })).toBeDefined();
	});

	it("renders correct href for each item", () => {
		render(<SettingsMobileNav pathname="/settings/profile" />);

		expect(screen.getByRole("link", { name: "Profile" }).getAttribute("href")).toBe(
			"/settings/profile"
		);
		expect(screen.getByRole("link", { name: "Security" }).getAttribute("href")).toBe(
			"/settings/security"
		);
		expect(screen.getByRole("link", { name: "Preferences" }).getAttribute("href")).toBe(
			"/settings/preferences"
		);
		expect(screen.getByRole("link", { name: "Account" }).getAttribute("href")).toBe(
			"/settings/account"
		);
	});

	it("marks nested paths as active", () => {
		render(<SettingsMobileNav pathname="/settings/security/2fa" />);

		const securityLink = screen.getByRole("link", { name: "Security" });
		expect(securityLink.getAttribute("aria-current")).toBe("page");
	});

	it("renders custom navigation items when provided", () => {
		const customItems = [
			{ label: "Custom 1", href: "/custom/1", icon: "User" },
			{ label: "Custom 2", href: "/custom/2", icon: "Shield" },
		] as const;

		render(<SettingsMobileNav pathname="/custom/1" items={customItems} />);

		expect(screen.getByText("Custom 1")).toBeDefined();
		expect(screen.getByText("Custom 2")).toBeDefined();
		expect(screen.queryByText("Profile")).toBeNull();
	});
});
