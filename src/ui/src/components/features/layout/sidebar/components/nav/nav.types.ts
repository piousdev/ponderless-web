import type { NavSection } from "../../sidebar.types";

/**
 * Nav component props
 */
export interface NavProps {
	/** Navigation sections to render */
	readonly sections: readonly NavSection[];
	/** Current pathname for active state detection */
	readonly pathname?: string;
}
