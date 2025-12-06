import type { Language } from "./components/language-selector";
import type { NotificationPreferences } from "./components/notification-settings";
import type { Theme } from "./components/theme-switcher";

/**
 * Preferences content props
 */
export interface PreferencesContentProps {
	/** Initial theme */
	readonly theme?: Theme;
	/** Initial language */
	readonly language?: Language;
	/** Initial notification preferences */
	readonly notifications?: NotificationPreferences;
}
