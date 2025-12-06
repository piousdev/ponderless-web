import type { User } from "better-auth";
import type { ReactNode } from "react";
import type { NavSection } from "../sidebar";

/**
 * App shell component props
 */
export interface AppShellProps {
	/** Current authenticated user */
	readonly user: User | null;
	/** Page title for header */
	readonly title?: string;
	/** Current pathname for navigation highlighting */
	readonly pathname?: string;
	/** Custom navigation sections (optional override) */
	readonly sections?: readonly NavSection[];
	/** Page content */
	readonly children: ReactNode;
}
