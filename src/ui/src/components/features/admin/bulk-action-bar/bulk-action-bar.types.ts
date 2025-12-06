import type { ReactNode } from "react";

/**
 * Bulk action definition
 */
export type BulkAction = Readonly<{
	/** Unique action ID */
	id: string;
	/** Button label */
	label: string;
	/** Button variant */
	variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
	/** Icon to show before label */
	icon?: ReactNode;
	/** Whether action is disabled */
	disabled?: boolean;
	/** Action handler */
	onClick: () => void;
}>;

/**
 * Props for the BulkActionBar component
 */
export interface BulkActionBarProps {
	/** Number of selected items */
	readonly selectedCount: number;
	/** Available bulk actions */
	readonly actions: readonly BulkAction[];
	/** Callback to clear selection */
	readonly onClearSelection?: () => void;
	/** Whether the bar is visible (typically when selectedCount > 0) */
	readonly visible?: boolean;
	/** Additional CSS class */
	readonly className?: string;
	/** Test ID for testing */
	readonly testId?: string;
}
