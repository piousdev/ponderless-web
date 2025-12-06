"use client";

import { LanguageSelector } from "./components/language-selector";
import { NotificationSettings } from "./components/notification-settings";
import { ThemeSwitcher } from "./components/theme-switcher";
import type { PreferencesContentProps } from "./preferences-content.types";

/**
 * Section component for consistent layout matching profile/security pages
 */
function PreferencesSection({
	label,
	description,
	children,
}: {
	readonly label: string;
	readonly description?: string;
	readonly children: React.ReactNode;
}) {
	return (
		<div className="grid grid-cols-1 gap-4 py-8 sm:grid-cols-3 sm:gap-12">
			<div>
				<h3 className="text-[13px] font-medium tracking-wide text-muted-foreground uppercase">
					{label}
				</h3>
				{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
			</div>
			<div className="sm:col-span-2">{children}</div>
		</div>
	);
}

/**
 * Preferences settings content container.
 *
 * Renders all preference-related settings:
 * - Theme switcher (light/dark/system)
 * - Language selector
 * - Notification preferences
 *
 * Uses the same two-column section layout as profile and security pages
 * for visual consistency across settings.
 *
 * @example
 * ```tsx
 * <PreferencesContent
 *   theme="system"
 *   language="en"
 * />
 * ```
 */
export function PreferencesContent({ theme, language, notifications }: PreferencesContentProps) {
	return (
		<div className="divide-y divide-border">
			<PreferencesSection label="Appearance" description="Light, dark, or match your system">
				<ThemeSwitcher defaultTheme={theme} />
			</PreferencesSection>
			<PreferencesSection label="Language" description="For the app interface">
				<LanguageSelector defaultLanguage={language} />
			</PreferencesSection>
			<PreferencesSection label="Notifications" description="Email and in-app alerts">
				<NotificationSettings defaultPreferences={notifications} />
			</PreferencesSection>
		</div>
	);
}
