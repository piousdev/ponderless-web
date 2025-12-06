/**
 * Export data status
 */
export type ExportStatus = "idle" | "processing" | "ready" | "error";

/**
 * Export data props
 */
export interface ExportDataProps {
	/** Callback when export is requested */
	readonly onExportRequest?: () => void;
}
