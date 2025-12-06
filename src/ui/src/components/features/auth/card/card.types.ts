import type { ReactNode } from "react";

/**
 * Auth card component props
 */
export interface CardProps {
	/** Card title */
	readonly title: string;
	/** Card description */
	readonly description?: string;
	/** Card content */
	readonly children: ReactNode;
	/** Footer content (e.g., links to other auth pages) */
	readonly footer?: ReactNode;
	/** Whether to show the app logo */
	readonly showLogo?: boolean;
}
