import type { User } from "better-auth";

/**
 * Settings navigation item
 */
export type SettingsNavItem = Readonly<{
	/** Display label */
	label: string;
	/** Route path */
	href: string;
	/** Lucide icon name */
	icon: string;
	/** Description for accessibility */
	description?: string;
}>;

/**
 * Settings layout props
 */
export interface SettingsLayoutProps {
	/** Current authenticated user */
	readonly user: User;
	/** Current pathname for active state */
	readonly pathname: string;
	/** Page title */
	readonly title?: string;
	/** Page description */
	readonly description?: string;
	/** Children content */
	readonly children: React.ReactNode;
}

/**
 * Settings sidebar props
 */
export interface SettingsSidebarProps {
	/** Current pathname for active state */
	readonly pathname: string;
	/** Navigation items */
	readonly items?: readonly SettingsNavItem[];
}

/**
 * Settings header props
 */
export interface SettingsHeaderProps {
	/** Page title */
	readonly title: string;
	/** Page description */
	readonly description?: string;
}
