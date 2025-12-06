/**
 * Notification preferences
 */
export interface NotificationPreferences {
	/** Email notification settings */
	readonly email: {
		readonly marketing: boolean;
		readonly productUpdates: boolean;
		readonly weeklyDigest: boolean;
	};
	/** In-app notification settings */
	readonly inApp: {
		readonly achievements: boolean;
		readonly streakReminders: boolean;
		readonly dailyAssignment: boolean;
	};
}

/**
 * Notification settings props
 */
export interface NotificationSettingsProps {
	/** Initial notification preferences */
	readonly defaultPreferences?: NotificationPreferences;
	/** Callback when preferences change */
	readonly onPreferencesChange?: (preferences: NotificationPreferences) => void;
}

/**
 * Default notification preferences
 */
export const DEFAULT_PREFERENCES: NotificationPreferences = {
	email: {
		marketing: false,
		productUpdates: true,
		weeklyDigest: true,
	},
	inApp: {
		achievements: true,
		streakReminders: true,
		dailyAssignment: true,
	},
};
