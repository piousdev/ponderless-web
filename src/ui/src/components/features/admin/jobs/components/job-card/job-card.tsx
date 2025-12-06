/**
 * JobCard Component
 *
 * Displays a single job's status with action buttons
 */

import { CheckCircle, Clock, Loader2, Pause, Play, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { JobCardProps } from "../../jobs.types";

/**
 * Format a date string for display
 */
function formatDate(dateString: string | null | undefined): string {
	if (!dateString) return "Never";
	const date = new Date(dateString);
	return date.toLocaleString();
}

/**
 * Format job name for display
 */
function formatJobName(name: string): string {
	return name
		.split("-")
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(" ");
}

export function JobCard({ job, onTrigger, onStart, onStop, isActionPending }: JobCardProps) {
	return (
		<Card data-testid={`job-card-${job.name}`}>
			<CardHeader className="pb-3">
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-2">
						<CardTitle className="text-lg">{formatJobName(job.name)}</CardTitle>
						{job.enabled ? (
							<Badge variant="default" className="bg-green-500">
								<CheckCircle className="mr-1 h-3 w-3" />
								Enabled
							</Badge>
						) : (
							<Badge variant="secondary">
								<Pause className="mr-1 h-3 w-3" />
								Disabled
							</Badge>
						)}
					</div>
					<div className="flex items-center gap-2">
						<Button
							variant="outline"
							size="sm"
							onClick={onTrigger}
							disabled={isActionPending}
							data-testid={`trigger-${job.name}`}
						>
							{isActionPending ? (
								<Loader2 className="mr-1 h-4 w-4 animate-spin" />
							) : (
								<RefreshCw className="mr-1 h-4 w-4" />
							)}
							Run Now
						</Button>
						{job.enabled ? (
							<Button
								variant="outline"
								size="sm"
								onClick={onStop}
								disabled={isActionPending}
								data-testid={`stop-${job.name}`}
							>
								<Pause className="mr-1 h-4 w-4" />
								Disable
							</Button>
						) : (
							<Button
								variant="outline"
								size="sm"
								onClick={onStart}
								disabled={isActionPending}
								data-testid={`start-${job.name}`}
							>
								<Play className="mr-1 h-4 w-4" />
								Enable
							</Button>
						)}
					</div>
				</div>
				<CardDescription className="font-mono text-xs">{job.name}</CardDescription>
			</CardHeader>
			<CardContent>
				<div className="grid grid-cols-2 gap-4 text-sm">
					<div>
						<p className="text-muted-foreground">Previous Run</p>
						<p className="font-medium">{formatDate(job.previousRun)}</p>
					</div>
					<div>
						<p className="text-muted-foreground">Next Run</p>
						<p className="font-medium flex items-center gap-1">
							<Clock className="h-3 w-3" />
							{formatDate(job.nextRun)}
						</p>
					</div>
				</div>
			</CardContent>
		</Card>
	);
}
