/**
 * Audit Log List
 *
 * Displays a table of audit log entries
 */

import { format } from "date-fns";
import { Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { AuditLogEntry, AuditLogListProps } from "../../audit-log.types";

function getActionBadgeVariant(
	action: string
): "default" | "secondary" | "destructive" | "outline" {
	if (action.includes("delete") || action.includes("remove")) return "destructive";
	if (action.includes("create") || action.includes("add")) return "default";
	if (action.includes("update") || action.includes("edit")) return "secondary";
	return "outline";
}

function getActorBadgeVariant(actorType: string): "default" | "secondary" | "outline" {
	switch (actorType) {
		case "user":
			return "default";
		case "system":
			return "secondary";
		case "api":
			return "outline";
		default:
			return "outline";
	}
}

function LoadingSkeleton() {
	return (
		<div className="space-y-2" data-testid="list-loading">
			{[1, 2, 3, 4, 5].map((i) => (
				<Skeleton key={i} className="h-12 w-full" />
			))}
		</div>
	);
}

export function AuditLogList({ entries, isLoading, onViewDetails }: AuditLogListProps) {
	if (isLoading) {
		return <LoadingSkeleton />;
	}

	if (entries.length === 0) {
		return (
			<div className="text-muted-foreground text-center py-8" data-testid="list-empty">
				No audit log entries found
			</div>
		);
	}

	return (
		<div className="rounded-md border" data-testid="audit-log-list">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Timestamp</TableHead>
						<TableHead>Actor</TableHead>
						<TableHead>Action</TableHead>
						<TableHead>Resource</TableHead>
						<TableHead>User</TableHead>
						<TableHead className="w-[80px]">Details</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{entries.map((entry: AuditLogEntry) => (
						<TableRow key={entry.id}>
							<TableCell className="font-mono text-xs">
								{format(new Date(entry.createdAt), "MMM d, HH:mm:ss")}
							</TableCell>
							<TableCell>
								<Badge variant={getActorBadgeVariant(entry.actorType)} className="capitalize">
									{entry.actorType}
								</Badge>
							</TableCell>
							<TableCell>
								<Badge variant={getActionBadgeVariant(entry.action)}>{entry.action}</Badge>
							</TableCell>
							<TableCell>
								<div className="flex flex-col">
									<span className="text-sm font-medium">{entry.resourceType}</span>
									{entry.resourceId && (
										<span className="text-muted-foreground text-xs font-mono truncate max-w-[150px]">
											{entry.resourceId}
										</span>
									)}
								</div>
							</TableCell>
							<TableCell>
								{entry.userName || entry.userEmail ? (
									<div className="flex flex-col">
										{entry.userName && <span className="text-sm">{entry.userName}</span>}
										{entry.userEmail && (
											<span className="text-muted-foreground text-xs">{entry.userEmail}</span>
										)}
									</div>
								) : (
									<span className="text-muted-foreground text-sm">System</span>
								)}
							</TableCell>
							<TableCell>
								<Button
									variant="ghost"
									size="icon"
									onClick={() => onViewDetails?.(entry)}
									data-testid={`view-entry-${entry.id}`}
								>
									<Eye className="h-4 w-4" />
									<span className="sr-only">View details</span>
								</Button>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}
