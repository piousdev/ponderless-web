"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type {
	NotificationPreferences,
	NotificationSettingsProps,
} from "./notification-settings.types";
import { DEFAULT_PREFERENCES } from "./notification-settings.types";

interface SettingOptionProps {
	readonly id: string;
	readonly label: string;
	readonly description: string;
	readonly checked: boolean;
	readonly onCheckedChange: (checked: boolean) => void;
}

/**
 * Individual setting option with checkbox, label, and description
 * Matches the reference design with checkbox on left, label bold, description below
 */
function SettingOption({ id, label, description, checked, onCheckedChange }: SettingOptionProps) {
	return (
		<div className="flex items-start gap-3">
			<Checkbox id={id} checked={checked} onCheckedChange={onCheckedChange} className="mt-0.5" />
			<div className="grid gap-1">
				<Label htmlFor={id} className="text-sm font-medium leading-none cursor-pointer">
					{label}
				</Label>
				<p className="text-sm text-muted-foreground">{description}</p>
			</div>
		</div>
	);
}

/**
 * Notification settings component.
 *
 * Features:
 * - Checkbox-based settings matching reference design
 * - Email notification toggles (marketing, updates, digest)
 * - In-app notification toggles (achievements, streaks, assignments)
 * - Auto-saves each toggle with toast feedback
 *
 * @example
 * ```tsx
 * <NotificationSettings
 *   onPreferencesChange={(prefs) => console.log('Preferences:', prefs)}
 * />
 * ```
 */
export function NotificationSettings({
	defaultPreferences = DEFAULT_PREFERENCES,
	onPreferencesChange,
}: NotificationSettingsProps) {
	const [preferences, setPreferences] = useState<NotificationPreferences>(defaultPreferences);

	const updateEmailPreference = (key: keyof NotificationPreferences["email"], value: boolean) => {
		const newPreferences = {
			...preferences,
			email: { ...preferences.email, [key]: value },
		};
		setPreferences(newPreferences);
		onPreferencesChange?.(newPreferences);

		toast.success("Preference saved", {
			description: value ? "Notification enabled" : "Notification disabled",
		});
	};

	const updateInAppPreference = (key: keyof NotificationPreferences["inApp"], value: boolean) => {
		const newPreferences = {
			...preferences,
			inApp: { ...preferences.inApp, [key]: value },
		};
		setPreferences(newPreferences);
		onPreferencesChange?.(newPreferences);

		toast.success("Preference saved", {
			description: value ? "Notification enabled" : "Notification disabled",
		});
	};

	return (
		<div className="space-y-6 max-w-lg">
			{/* Email Notifications */}
			<div className="space-y-4">
				<h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					Email Notifications
				</h4>
				<div className="space-y-4">
					<SettingOption
						id="email-marketing"
						label="Marketing emails"
						description="Receive tips, special offers, and product news"
						checked={preferences.email.marketing}
						onCheckedChange={(checked) => updateEmailPreference("marketing", checked)}
					/>
					<SettingOption
						id="email-updates"
						label="Product updates"
						description="Get notified about new features and improvements"
						checked={preferences.email.productUpdates}
						onCheckedChange={(checked) => updateEmailPreference("productUpdates", checked)}
					/>
					<SettingOption
						id="email-digest"
						label="Weekly digest"
						description="Receive a summary of your progress each week"
						checked={preferences.email.weeklyDigest}
						onCheckedChange={(checked) => updateEmailPreference("weeklyDigest", checked)}
					/>
				</div>
			</div>

			{/* In-App Notifications */}
			<div className="space-y-4">
				<h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					In-App Notifications
				</h4>
				<div className="space-y-4">
					<SettingOption
						id="inapp-achievements"
						label="Achievement notifications"
						description="Get notified when you earn achievements"
						checked={preferences.inApp.achievements}
						onCheckedChange={(checked) => updateInAppPreference("achievements", checked)}
					/>
					<SettingOption
						id="inapp-streak"
						label="Streak reminders"
						description="Remind me to maintain my learning streak"
						checked={preferences.inApp.streakReminders}
						onCheckedChange={(checked) => updateInAppPreference("streakReminders", checked)}
					/>
					<SettingOption
						id="inapp-daily"
						label="Daily assignment reminders"
						description="Remind me about my daily assignments"
						checked={preferences.inApp.dailyAssignment}
						onCheckedChange={(checked) => updateInAppPreference("dailyAssignment", checked)}
					/>
				</div>
			</div>
		</div>
	);
}
