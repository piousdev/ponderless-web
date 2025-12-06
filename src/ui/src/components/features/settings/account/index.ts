export { AccountContent } from "./account-content";
export type { AccountContentProps } from "./account-content.types";
export type {
	DeleteAccountProps,
	ExportDataProps,
	PrivacyPreferences,
	PrivacySettingsProps,
} from "./components";
// Re-export sub-components for granular use
export {
	DEFAULT_PRIVACY_PREFERENCES,
	DeleteAccount,
	ExportData,
	PrivacySettings,
} from "./components";
