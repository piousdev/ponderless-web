import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PrivacySettings } from "./privacy-settings";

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

describe("PrivacySettings", () => {
	it("renders all privacy toggles", () => {
		render(<PrivacySettings />);

		expect(screen.getByText("Public profile")).toBeDefined();
		expect(screen.getByText("Show activity status")).toBeDefined();
		expect(screen.getByText("Show achievements")).toBeDefined();
	});

	it("renders 3 switches", () => {
		render(<PrivacySettings />);

		const switches = screen.getAllByRole("switch");
		expect(switches.length).toBe(3);
	});

	it("uses default preferences", () => {
		render(<PrivacySettings />);

		// Public profile is off by default
		const profileSwitch = screen.getByRole("switch", { name: /public profile/i });
		expect(profileSwitch.getAttribute("data-state")).toBe("unchecked");

		// Activity status is on by default
		const activitySwitch = screen.getByRole("switch", { name: /activity status/i });
		expect(activitySwitch.getAttribute("data-state")).toBe("checked");
	});

	it("applies custom default preferences", () => {
		render(
			<PrivacySettings
				defaultPreferences={{
					profilePublic: true,
					showActivityStatus: false,
					showAchievements: false,
				}}
			/>
		);

		const profileSwitch = screen.getByRole("switch", { name: /public profile/i });
		expect(profileSwitch.getAttribute("data-state")).toBe("checked");
	});

	it("calls onPreferencesChange when toggle changes", async () => {
		const user = userEvent.setup();
		const onPreferencesChange = mock(() => {});

		render(<PrivacySettings onPreferencesChange={onPreferencesChange} />);

		const profileSwitch = screen.getByRole("switch", { name: /public profile/i });
		await user.click(profileSwitch);

		expect(onPreferencesChange).toHaveBeenCalled();
		const calls = onPreferencesChange.mock.calls as unknown as Array<[{ profilePublic: boolean }]>;
		expect(calls[0]?.[0]?.profilePublic).toBe(true);
	});

	it("renders legal documents section", () => {
		render(<PrivacySettings />);

		expect(screen.getByText("Legal Documents")).toBeDefined();
	});

	it("renders privacy policy link", () => {
		render(<PrivacySettings />);

		const privacyLink = screen.getByRole("link", { name: /privacy policy/i });
		expect(privacyLink.getAttribute("href")).toBe("/privacy");
	});

	it("renders terms of service link", () => {
		render(<PrivacySettings />);

		const termsLink = screen.getByRole("link", { name: /terms of service/i });
		expect(termsLink.getAttribute("href")).toBe("/terms");
	});

	it("toggles switch state when clicked", async () => {
		const user = userEvent.setup();
		render(<PrivacySettings />);

		const profileSwitch = screen.getByRole("switch", { name: /public profile/i });
		expect(profileSwitch.getAttribute("data-state")).toBe("unchecked");

		await user.click(profileSwitch);

		expect(profileSwitch.getAttribute("data-state")).toBe("checked");
	});

	it("renders descriptions for each toggle", () => {
		render(<PrivacySettings />);

		expect(screen.getByText(/view your profile/i)).toBeDefined();
		expect(screen.getByText(/actively learning/i)).toBeDefined();
		expect(screen.getByText(/badges and achievements/i)).toBeDefined();
	});
});
