import type { User } from "better-auth";

/**
 * User roles in the system (matches API roles)
 */
export type UserRole = "super_admin" | "admin" | "moderator" | "premium" | "user";

/**
 * User type extended with role for role-based navigation
 */
export type UserWithRole = User & {
	readonly role?: UserRole;
};

/**
 * Roles that have admin access
 */
export const ADMIN_ROLES: readonly UserRole[] = ["super_admin", "admin", "moderator"] as const;

/**
 * Sub-navigation item (child of a collapsible nav item)
 */
export type NavSubItem = Readonly<{
	/** Display label */
	label: string;
	/** Route path */
	href: string;
	/** Roles allowed to see this item (if not set, visible to all) */
	roles?: readonly UserRole[];
}>;

/**
 * Group of sub-navigation items with a title
 */
export type NavSubGroup = Readonly<{
	/** Group title */
	title: string;
	/** Sub-items in this group */
	items: readonly NavSubItem[];
	/** Roles allowed to see this group (if not set, visible to all) */
	roles?: readonly UserRole[];
}>;

/**
 * Navigation item in the sidebar
 */
export type NavItem = Readonly<{
	/** Display label */
	label: string;
	/** Route path (optional if has children - clicking opens/closes) */
	href?: string;
	/** Lucide icon name */
	icon: string;
	/** Whether this item is currently active */
	isActive?: boolean;
	/** Badge count (e.g., notifications) */
	badge?: number;
	/** Roles allowed to see this item (if not set, visible to all) */
	roles?: readonly UserRole[];
	/** Grouped children for collapsible menu (accordion style) */
	children?: readonly NavSubGroup[];
	/** Whether collapsible is open by default */
	defaultOpen?: boolean;
}>;

/**
 * Navigation section grouping related items
 */
export type NavSection = Readonly<{
	/** Section title (optional) */
	title?: string;
	/** Navigation items in this section */
	items: readonly NavItem[];
	/** Roles allowed to see this section (if not set, visible to all) */
	roles?: readonly UserRole[];
}>;

/**
 * Sidebar component props
 */
export interface SidebarProps {
	/** Current authenticated user (with optional role) */
	readonly user: UserWithRole | null;
	/** Navigation sections to display */
	readonly sections?: readonly NavSection[];
	/** Current pathname for active state */
	readonly pathname?: string;
	/** Callback when sidebar is collapsed/expanded */
	readonly onCollapsedChange?: (collapsed: boolean) => void;
}
