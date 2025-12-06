import type { User } from "better-auth";

/**
 * Header component props
 */
export interface HeaderProps {
	/** Current authenticated user (deprecated - UserMenu uses useSession() internally) */
	readonly user?: User | null;
	/** Page title to display (used as last breadcrumb segment if no pathname) */
	readonly title?: string;
	/** Current pathname for auto-generating breadcrumbs */
	readonly pathname?: string;
	/** Whether to show the sidebar toggle (mobile) */
	readonly showSidebarToggle?: boolean;
}
