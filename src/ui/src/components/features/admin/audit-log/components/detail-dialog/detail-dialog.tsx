/**
 * Audit Log Detail Dialog
 *
 * Shows detailed information about a single audit log entry
 */

import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { AuditLogDetailDialogProps } from "../../audit-log.types";

function DetailRow({ label, value }: { readonly label: string; readonly value: React.ReactNode }) {
	return (
		<div className="flex flex-col gap-1">
			<span className="text-muted-foreground text-sm font-medium">{label}</span>
			<span className="text-sm">{value || "-"}</span>
		</div>
	);
}

function JsonBlock({ data }: { readonly data: Record<string, unknown> | null }) {
	if (!data) return <span className="text-muted-foreground text-sm">No data</span>;

	return (
		<pre className="bg-muted rounded-md p-3 text-xs overflow-x-auto">
			{JSON.stringify(data, null, 2)}
		</pre>
	);
}

export function AuditLogDetailDialog({ entry, open, onOpenChange }: AuditLogDetailDialogProps) {
	if (!entry) return null;

	const formattedDate = format(new Date(entry.createdAt), "PPpp");

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-2xl max-h-[85vh]">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						Audit Log Entry
						<Badge variant="outline">{entry.action}</Badge>
					</DialogTitle>
					<DialogDescription>
						{entry.resourceType} • {formattedDate}
					</DialogDescription>
				</DialogHeader>

				<ScrollArea className="max-h-[60vh] pr-4">
					<div className="space-y-6">
						{/* Basic Info */}
						<div className="grid grid-cols-2 gap-4">
							<DetailRow label="Entry ID" value={entry.id} />
							<DetailRow label="Action" value={entry.action} />
							<DetailRow label="Resource Type" value={entry.resourceType} />
							<DetailRow label="Resource ID" value={entry.resourceId} />
							<DetailRow
								label="Actor Type"
								value={
									<Badge variant="secondary" className="capitalize">
										{entry.actorType}
									</Badge>
								}
							/>
							<DetailRow label="Timestamp" value={formattedDate} />
						</div>

						<Separator />

						{/* User Info */}
						<div>
							<h4 className="font-medium mb-3">User Information</h4>
							<div className="grid grid-cols-2 gap-4">
								<DetailRow label="User ID" value={entry.userId} />
								<DetailRow label="User Name" value={entry.userName} />
								<DetailRow label="User Email" value={entry.userEmail} />
							</div>
						</div>

						<Separator />

						{/* Request Info */}
						<div>
							<h4 className="font-medium mb-3">Request Details</h4>
							<div className="grid grid-cols-2 gap-4">
								<DetailRow label="IP Address" value={entry.ipAddress} />
								<DetailRow
									label="User Agent"
									value={
										entry.userAgent ? (
											<span className="text-xs break-all">{entry.userAgent}</span>
										) : null
									}
								/>
							</div>
						</div>

						{/* Changes */}
						{entry.changes && Object.keys(entry.changes).length > 0 && (
							<>
								<Separator />
								<div>
									<h4 className="font-medium mb-3">Changes</h4>
									<JsonBlock data={entry.changes} />
								</div>
							</>
						)}

						{/* Metadata */}
						{entry.metadata && Object.keys(entry.metadata).length > 0 && (
							<>
								<Separator />
								<div>
									<h4 className="font-medium mb-3">Metadata</h4>
									<JsonBlock data={entry.metadata} />
								</div>
							</>
						)}
					</div>
				</ScrollArea>
			</DialogContent>
		</Dialog>
	);
}
