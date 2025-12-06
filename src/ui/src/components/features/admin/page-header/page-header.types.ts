import type { ReactNode } from "react";

/**
 * Props for the AdminPageHeader component
 */
export interface AdminPageHeaderProps {
	/** Page title */
	readonly title: string;
	/** Optional description text */
	readonly description?: string;
	/** Breadcrumb items (optional) */
	readonly breadcrumbs?: readonly BreadcrumbItem[];
	/** Action buttons slot (right side) */
	readonly actions?: ReactNode;
	/** Additional CSS class */
	readonly className?: string;
	/** Test ID for testing */
	readonly testId?: string;
}

/**
 * Breadcrumb item
 */
export type BreadcrumbItem = Readonly<{
	/** Label text */
	label: string;
	/** Link href (optional - last item typically has no href) */
	href?: string;
}>;
