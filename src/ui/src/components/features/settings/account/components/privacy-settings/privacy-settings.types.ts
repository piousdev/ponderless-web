/**
 * Privacy preferences
 */
export interface PrivacyPreferences {
	/** Whether profile is public */
	readonly profilePublic: boolean;
	/** Whether to show activity status */
	readonly showActivityStatus: boolean;
	/** Whether to show achievements publicly */
	readonly showAchievements: boolean;
}

/**
 * Privacy settings props
 */
export interface PrivacySettingsProps {
	/** Initial privacy preferences */
	readonly defaultPreferences?: PrivacyPreferences;
	/** Callback when preferences change */
	readonly onPreferencesChange?: (preferences: PrivacyPreferences) => void;
}

/**
 * Default privacy preferences
 */
export const DEFAULT_PRIVACY_PREFERENCES: PrivacyPreferences = {
	profilePublic: false,
	showActivityStatus: true,
	showAchievements: true,
};
