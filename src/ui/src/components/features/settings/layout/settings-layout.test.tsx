import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { SettingsHeader, SettingsLayout, SettingsSidebar } from "./settings-layout";

afterEach(() => {
	cleanup();
});

// Mock user for tests
const mockUser = {
	id: "user-1",
	name: "Test User",
	email: "test@example.com",
	emailVerified: true,
	createdAt: new Date(),
	updatedAt: new Date(),
};

describe("SettingsSidebar", () => {
	it("renders all navigation items", () => {
		render(<SettingsSidebar pathname="/settings/profile" />);

		expect(screen.getByText("Profile")).toBeDefined();
		expect(screen.getByText("Security")).toBeDefined();
		expect(screen.getByText("Preferences")).toBeDefined();
		expect(screen.getByText("Account")).toBeDefined();
	});

	it("marks current page as active", () => {
		render(<SettingsSidebar pathname="/settings/security" />);

		const securityLink = screen.getByRole("link", { name: /Security/i });
		expect(securityLink.getAttribute("aria-current")).toBe("page");
	});

	it("does not mark other pages as active", () => {
		render(<SettingsSidebar pathname="/settings/security" />);

		const profileLink = screen.getByRole("link", { name: /Profile/i });
		expect(profileLink.getAttribute("aria-current")).toBeNull();
	});

	it("renders navigation landmark", () => {
		render(<SettingsSidebar pathname="/settings/profile" />);

		expect(screen.getByRole("navigation", { name: "Settings navigation" })).toBeDefined();
	});

	it("renders item descriptions", () => {
		render(<SettingsSidebar pathname="/settings/profile" />);

		expect(screen.getByText("Manage your profile information")).toBeDefined();
		expect(screen.getByText("Password, 2FA, and sessions")).toBeDefined();
	});
});

describe("SettingsHeader", () => {
	it("renders title", () => {
		render(<SettingsHeader title="Profile Settings" />);

		expect(screen.getByRole("heading", { name: "Profile Settings" })).toBeDefined();
	});

	it("renders description when provided", () => {
		render(<SettingsHeader title="Profile" description="Manage your profile information" />);

		expect(screen.getByText("Manage your profile information")).toBeDefined();
	});

	it("does not render description when not provided", () => {
		render(<SettingsHeader title="Profile" />);

		const description = screen.queryByText("Manage your profile information");
		expect(description).toBeNull();
	});
});

describe("SettingsLayout", () => {
	it("renders sidebar and content", () => {
		render(
			<SettingsLayout user={mockUser} pathname="/settings/profile" title="Profile">
				<div data-testid="content">Content here</div>
			</SettingsLayout>
		);

		// Both mobile and desktop navigation should be present
		const navElements = screen.getAllByRole("navigation");
		expect(navElements.length).toBe(2);
		expect(screen.getByTestId("content")).toBeDefined();
	});

	it("renders page title", () => {
		render(
			<SettingsLayout user={mockUser} pathname="/settings/profile" title="Profile Settings">
				<div>Content</div>
			</SettingsLayout>
		);

		expect(screen.getByRole("heading", { name: "Profile Settings" })).toBeDefined();
	});

	it("renders children content", () => {
		render(
			<SettingsLayout user={mockUser} pathname="/settings/profile" title="Profile">
				<p>Custom content</p>
			</SettingsLayout>
		);

		expect(screen.getByText("Custom content")).toBeDefined();
	});

	it("renders settings heading in sidebar", () => {
		render(
			<SettingsLayout user={mockUser} pathname="/settings/profile" title="Profile">
				<div>Content</div>
			</SettingsLayout>
		);

		expect(screen.getByRole("heading", { name: "Settings" })).toBeDefined();
	});
});
