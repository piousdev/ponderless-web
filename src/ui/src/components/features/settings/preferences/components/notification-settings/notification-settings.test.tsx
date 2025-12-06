import { afterEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificationSettings } from "./notification-settings";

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

describe("NotificationSettings", () => {
	it("renders email notification section", () => {
		render(<NotificationSettings />);

		expect(screen.getByText("Email Notifications")).toBeDefined();
		expect(screen.getByText("Marketing emails")).toBeDefined();
		expect(screen.getByText("Product updates")).toBeDefined();
		expect(screen.getByText("Weekly digest")).toBeDefined();
	});

	it("renders in-app notification section", () => {
		render(<NotificationSettings />);

		expect(screen.getByText("In-App Notifications")).toBeDefined();
		expect(screen.getByText("Achievement notifications")).toBeDefined();
		expect(screen.getByText("Streak reminders")).toBeDefined();
		expect(screen.getByText("Daily assignment reminders")).toBeDefined();
	});

	it("renders 6 checkboxes total", () => {
		render(<NotificationSettings />);

		const checkboxes = screen.getAllByRole("checkbox");
		expect(checkboxes.length).toBe(6);
	});

	it("uses default preferences", () => {
		render(<NotificationSettings />);

		// Marketing is off by default
		const marketingCheckbox = screen.getByRole("checkbox", { name: /marketing/i });
		expect(marketingCheckbox.getAttribute("data-state")).toBe("unchecked");

		// Product updates is on by default
		const updatesCheckbox = screen.getByRole("checkbox", { name: /product updates/i });
		expect(updatesCheckbox.getAttribute("data-state")).toBe("checked");
	});

	it("applies custom default preferences", () => {
		render(
			<NotificationSettings
				defaultPreferences={{
					email: {
						marketing: true,
						productUpdates: false,
						weeklyDigest: false,
					},
					inApp: {
						achievements: false,
						streakReminders: false,
						dailyAssignment: false,
					},
				}}
			/>
		);

		const marketingCheckbox = screen.getByRole("checkbox", { name: /marketing/i });
		expect(marketingCheckbox.getAttribute("data-state")).toBe("checked");
	});

	it("calls onPreferencesChange when checkbox changes", async () => {
		const user = userEvent.setup();
		const onPreferencesChange = mock(() => {});

		render(<NotificationSettings onPreferencesChange={onPreferencesChange} />);

		const marketingCheckbox = screen.getByRole("checkbox", { name: /marketing/i });
		await user.click(marketingCheckbox);

		expect(onPreferencesChange).toHaveBeenCalled();
		const calls = onPreferencesChange.mock.calls as unknown as Array<
			[{ email: { marketing: boolean } }]
		>;
		expect(calls[0]?.[0]?.email.marketing).toBe(true);
	});

	it("toggles checkbox state when clicked", async () => {
		const user = userEvent.setup();
		render(<NotificationSettings />);

		const marketingCheckbox = screen.getByRole("checkbox", { name: /marketing/i });
		expect(marketingCheckbox.getAttribute("data-state")).toBe("unchecked");

		await user.click(marketingCheckbox);

		await waitFor(() => {
			expect(marketingCheckbox.getAttribute("data-state")).toBe("checked");
		});
	});

	it("renders descriptions for each checkbox", () => {
		render(<NotificationSettings />);

		expect(screen.getByText(/tips, special offers/i)).toBeDefined();
		expect(screen.getByText(/new features and improvements/i)).toBeDefined();
		expect(screen.getByText(/summary of your progress/i)).toBeDefined();
		expect(screen.getByText(/when you earn achievements/i)).toBeDefined();
		expect(screen.getByText(/maintain my learning streak/i)).toBeDefined();
		expect(screen.getByText(/daily assignments/i)).toBeDefined();
	});

	it("renders section headers with uppercase styling", () => {
		render(<NotificationSettings />);

		const emailHeader = screen.getByText("Email Notifications");
		const inAppHeader = screen.getByText("In-App Notifications");

		expect(emailHeader.classList.contains("uppercase")).toBe(true);
		expect(inAppHeader.classList.contains("uppercase")).toBe(true);
	});

	it("renders labels as clickable", () => {
		render(<NotificationSettings />);

		const label = screen.getByText("Marketing emails");
		expect(label.classList.contains("cursor-pointer")).toBe(true);
	});
});
