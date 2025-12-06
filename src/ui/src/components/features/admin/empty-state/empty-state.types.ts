import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Props for the AdminEmptyState component
 */
export interface AdminEmptyStateProps {
	/** Icon to display */
	readonly icon?: LucideIcon;
	/** Main title */
	readonly title: string;
	/** Description text */
	readonly description?: string;
	/** Primary action button */
	readonly action?: ReactNode;
	/** Secondary action button */
	readonly secondaryAction?: ReactNode;
	/** Additional CSS class */
	readonly className?: string;
	/** Test ID for testing */
	readonly testId?: string;
}
