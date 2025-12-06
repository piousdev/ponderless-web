import type { SettingsNavItem } from "../../settings-layout.types";

/**
 * Settings mobile navigation props
 */
export interface SettingsMobileNavProps {
	/** Current pathname for active state */
	readonly pathname: string;
	/** Navigation items */
	readonly items?: readonly SettingsNavItem[];
}
