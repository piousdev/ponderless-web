import type { User } from "better-auth";
import type { PrivacyPreferences } from "./components/privacy-settings";

/**
 * Account content props
 */
export interface AccountContentProps {
	/** Current user */
	readonly user: User;
	/** Initial privacy preferences */
	readonly privacyPreferences?: PrivacyPreferences;
}
