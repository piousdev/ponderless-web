/**
 * Subscriptions List
 *
 * Displays a table of subscriptions with actions
 */

import { format } from "date-fns";
import { Calendar, Eye, MoreHorizontal, Play, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type {
	Subscription,
	SubscriptionStatus,
	SubscriptionsListProps,
} from "../../subscriptions.types";

function getStatusBadgeVariant(
	status: SubscriptionStatus
): "default" | "secondary" | "destructive" | "outline" {
	switch (status) {
		case "active":
			return "default";
		case "trialing":
			return "secondary";
		case "past_due":
		case "canceled":
		case "expired":
			return "destructive";
		case "paused":
			return "outline";
		default:
			return "outline";
	}
}

function formatCurrency(amount: number): string {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
	}).format(amount / 100);
}

function LoadingSkeleton() {
	return (
		<div className="space-y-2" data-testid="list-loading">
			{[1, 2, 3, 4, 5].map((i) => (
				<Skeleton key={i} className="h-16 w-full" />
			))}
		</div>
	);
}

export function SubscriptionsList({
	subscriptions,
	isLoading,
	onViewDetails,
	onCancel,
	onExtend,
	onResume,
}: SubscriptionsListProps) {
	if (isLoading) {
		return <LoadingSkeleton />;
	}

	if (subscriptions.length === 0) {
		return (
			<div className="text-muted-foreground text-center py-8" data-testid="list-empty">
				No subscriptions found
			</div>
		);
	}

	return (
		<div className="rounded-md border" data-testid="subscriptions-list">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>User</TableHead>
						<TableHead>Plan</TableHead>
						<TableHead>Status</TableHead>
						<TableHead>Period End</TableHead>
						<TableHead>Price</TableHead>
						<TableHead className="w-[80px]">Actions</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{subscriptions.map((sub: Subscription) => (
						<TableRow key={sub.id}>
							<TableCell>
								<div className="flex flex-col">
									<span className="font-medium">{sub.userName}</span>
									<span className="text-muted-foreground text-xs">{sub.userEmail}</span>
								</div>
							</TableCell>
							<TableCell>
								<span className="font-medium">{sub.planName}</span>
							</TableCell>
							<TableCell>
								<div className="flex flex-col gap-1">
									<Badge variant={getStatusBadgeVariant(sub.status)} className="w-fit capitalize">
										{sub.status.replace("_", " ")}
									</Badge>
									{sub.cancelAtPeriodEnd && (
										<span className="text-muted-foreground text-xs">Cancels at period end</span>
									)}
								</div>
							</TableCell>
							<TableCell>
								<div className="flex flex-col">
									<span className="text-sm">
										{format(new Date(sub.currentPeriodEnd), "MMM d, yyyy")}
									</span>
									{sub.trialEnd && new Date(sub.trialEnd) > new Date() && (
										<span className="text-muted-foreground text-xs">
											Trial until {format(new Date(sub.trialEnd), "MMM d")}
										</span>
									)}
								</div>
							</TableCell>
							<TableCell>
								<span className="font-mono text-sm">{formatCurrency(sub.planPrice)}</span>
							</TableCell>
							<TableCell>
								<DropdownMenu>
									<DropdownMenuTrigger asChild>
										<Button variant="ghost" size="icon" data-testid={`actions-${sub.id}`}>
											<MoreHorizontal className="h-4 w-4" />
											<span className="sr-only">Actions</span>
										</Button>
									</DropdownMenuTrigger>
									<DropdownMenuContent align="end">
										<DropdownMenuItem onClick={() => onViewDetails?.(sub)}>
											<Eye className="mr-2 h-4 w-4" />
											View Details
										</DropdownMenuItem>
										<DropdownMenuSeparator />
										<DropdownMenuItem onClick={() => onExtend?.(sub)}>
											<Calendar className="mr-2 h-4 w-4" />
											Extend Period
										</DropdownMenuItem>
										{sub.cancelAtPeriodEnd ? (
											<DropdownMenuItem onClick={() => onResume?.(sub)}>
												<Play className="mr-2 h-4 w-4" />
												Resume Subscription
											</DropdownMenuItem>
										) : (
											sub.status !== "canceled" &&
											sub.status !== "expired" && (
												<DropdownMenuItem
													onClick={() => onCancel?.(sub)}
													className="text-destructive"
												>
													<XCircle className="mr-2 h-4 w-4" />
													Cancel Subscription
												</DropdownMenuItem>
											)
										)}
									</DropdownMenuContent>
								</DropdownMenu>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}
