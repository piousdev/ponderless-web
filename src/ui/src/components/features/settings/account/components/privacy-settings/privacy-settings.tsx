"use client";

import { ExternalLink, Shield } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import type { PrivacyPreferences, PrivacySettingsProps } from "./privacy-settings.types";
import { DEFAULT_PRIVACY_PREFERENCES } from "./privacy-settings.types";

interface PrivacyToggleProps {
	readonly id: string;
	readonly label: string;
	readonly description: string;
	readonly checked: boolean;
	readonly onCheckedChange: (checked: boolean) => void;
}

function PrivacyToggle({ id, label, description, checked, onCheckedChange }: PrivacyToggleProps) {
	return (
		<div className="flex items-center justify-between gap-4">
			<div className="space-y-0.5">
				<Label htmlFor={id} className="text-sm font-medium">
					{label}
				</Label>
				<p className="text-xs text-muted-foreground">{description}</p>
			</div>
			<Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
		</div>
	);
}

/**
 * Privacy settings component.
 *
 * Features:
 * - Profile visibility toggle
 * - Activity status toggle
 * - Achievement visibility toggle
 * - Links to Privacy Policy and Terms
 * - Auto-saves each toggle with toast feedback
 *
 * @example
 * ```tsx
 * <PrivacySettings
 *   onPreferencesChange={(prefs) => console.log('Privacy:', prefs)}
 * />
 * ```
 */
export function PrivacySettings({
	defaultPreferences = DEFAULT_PRIVACY_PREFERENCES,
	onPreferencesChange,
}: PrivacySettingsProps) {
	const [preferences, setPreferences] = useState<PrivacyPreferences>(defaultPreferences);

	const updatePreference = <K extends keyof PrivacyPreferences>(
		key: K,
		value: PrivacyPreferences[K]
	) => {
		const newPreferences = { ...preferences, [key]: value };
		setPreferences(newPreferences);
		onPreferencesChange?.(newPreferences);

		toast.success("Privacy setting saved", {
			description: "Your privacy preference has been updated.",
		});
	};

	return (
		<div className="space-y-6">
			<div className="space-y-4">
				<PrivacyToggle
					id="profile-public"
					label="Public profile"
					description="Allow others to view your profile and learning statistics"
					checked={preferences.profilePublic}
					onCheckedChange={(checked) => updatePreference("profilePublic", checked)}
				/>
				<PrivacyToggle
					id="activity-status"
					label="Show activity status"
					description="Let others see when you're actively learning"
					checked={preferences.showActivityStatus}
					onCheckedChange={(checked) => updatePreference("showActivityStatus", checked)}
				/>
				<PrivacyToggle
					id="show-achievements"
					label="Show achievements"
					description="Display your earned badges and achievements publicly"
					checked={preferences.showAchievements}
					onCheckedChange={(checked) => updatePreference("showAchievements", checked)}
				/>
			</div>

			<Separator />

			<div className="space-y-3">
				<h4 className="text-sm font-medium flex items-center gap-2">
					<Shield className="h-4 w-4 text-muted-foreground" />
					Legal Documents
				</h4>
				<div className="flex flex-wrap gap-4">
					<a
						href="/privacy"
						className="text-sm text-primary hover:underline inline-flex items-center gap-1"
					>
						Privacy Policy
						<ExternalLink className="h-3 w-3" />
					</a>
					<a
						href="/terms"
						className="text-sm text-primary hover:underline inline-flex items-center gap-1"
					>
						Terms of Service
						<ExternalLink className="h-3 w-3" />
					</a>
				</div>
			</div>
		</div>
	);
}
