"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks";
import { apiClient } from "@/lib/api";
import type { ExportDataProps, ExportStatus } from "./export-data.types";

/**
 * Export data component for GDPR compliance.
 *
 * Features:
 * - Request data export button
 * - Processing/loading state
 * - Success state with download link
 * - Description of what data will be exported
 *
 * @example
 * ```tsx
 * <ExportData onExportRequest={() => console.log('Export requested')} />
 * ```
 */
export function ExportData({ onExportRequest }: ExportDataProps) {
	const [status, setStatus] = useState<ExportStatus>("idle");
	const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
	const isMobile = useIsMobile();

	const handleExport = async () => {
		setStatus("processing");
		onExportRequest?.();

		try {
			// Request data export from API
			interface ExportResponse {
				success: boolean;
				message: string;
				request: {
					id: string;
					status: "pending" | "processing" | "completed" | "failed";
					format: string;
					requestedAt: string;
					downloadUrl?: string;
					expiresAt?: string;
				};
			}
			const response = await apiClient.post<ExportResponse>("/account/export", { format: "json" });

			if (response.request.status === "completed" && response.request.downloadUrl) {
				// Export is already ready (e.g., from a previous request)
				setDownloadUrl(response.request.downloadUrl);
				setStatus("ready");
				toast.success("Export ready", {
					description: "Your data export is ready for download.",
				});
			} else {
				// Export request created, will need to poll for status
				toast.info("Export requested", {
					description: response.message,
				});
				// Poll for status until ready
				pollExportStatus();
			}
		} catch {
			setStatus("idle");
			toast.error("Export failed", {
				description: "Failed to prepare your data export. Please try again.",
			});
		}
	};

	const pollExportStatus = async () => {
		const maxAttempts = 30; // Poll for up to 30 seconds
		let attempts = 0;

		const poll = async () => {
			try {
				interface ExportStatusResponse {
					request: {
						id: string;
						status: "pending" | "processing" | "completed" | "failed";
						downloadUrl?: string | null;
					};
				}
				const response = await apiClient.get<ExportStatusResponse>("/account/export");

				if (response.request.status === "completed" && response.request.downloadUrl) {
					setDownloadUrl(response.request.downloadUrl);
					setStatus("ready");
					toast.success("Export ready", {
						description: "Your data export is ready for download.",
					});
					return;
				}

				if (response.request.status === "failed") {
					setStatus("idle");
					toast.error("Export failed", {
						description: "Your data export failed. Please try again.",
					});
					return;
				}

				// Keep polling if still pending/processing
				attempts++;
				if (attempts < maxAttempts) {
					setTimeout(poll, 1000);
				} else {
					setStatus("idle");
					toast.info("Export in progress", {
						description: "Your export is taking longer than expected. Check back later.",
					});
				}
			} catch {
				setStatus("idle");
				toast.error("Export failed", {
					description: "Failed to check export status. Please try again.",
				});
			}
		};

		poll();
	};

	const handleDownload = () => {
		if (downloadUrl) {
			// Create a temporary anchor and trigger download
			const link = document.createElement("a");
			link.href = downloadUrl;
			link.download = "ponderless-data-export.json";
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);

			toast.success("Download started", {
				description: "Your data export is being downloaded.",
			});
		}
		setStatus("idle");
		setDownloadUrl(null);
	};

	return (
		<div className="space-y-4">
			<p className="text-sm text-muted-foreground">Request a copy of your data including:</p>
			<ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
				<li>Profile information</li>
				<li>Learning progress and statistics</li>
				<li>Exercise history and responses</li>
				<li>Achievements and badges</li>
				<li>Account settings and preferences</li>
			</ul>

			{status === "ready" && (
				<Alert>
					<Download className="h-4 w-4" />
					<AlertDescription className="flex items-center justify-between">
						<span>Your data export is ready!</span>
						<Button size="sm" onClick={handleDownload}>
							Download
						</Button>
					</AlertDescription>
				</Alert>
			)}

			{status !== "ready" && (
				<Button
					onClick={handleExport}
					disabled={status === "processing"}
					className={isMobile ? "h-12 w-full" : "min-w-[140px]"}
				>
					{status === "processing" ? (
						<>
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
							Preparing export...
						</>
					) : (
						<>
							<Download className="mr-2 h-4 w-4" />
							Request Data Export
						</>
					)}
				</Button>
			)}

			<p className="text-xs text-muted-foreground">
				Processing may take a few minutes. You'll be notified when your export is ready.
			</p>
		</div>
	);
}
