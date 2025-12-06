/**
 * Subscription Detail Dialog
 *
 * Shows detailed information about a subscription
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
import { Skeleton } from "@/components/ui/skeleton";
import type { SubscriptionDetailDialogProps, SubscriptionStatus } from "../../subscriptions.types";

function DetailRow({ label, value }: { readonly label: string; readonly value: React.ReactNode }) {
	return (
		<div className="flex flex-col gap-1">
			<span className="text-muted-foreground text-sm font-medium">{label}</span>
			<span className="text-sm">{value || "-"}</span>
		</div>
	);
}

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

function formatDate(date: string | null): string {
	if (!date) return "-";
	return format(new Date(date), "PPpp");
}

export function SubscriptionDetailDialog({
	subscription,
	open,
	onOpenChange,
	isLoading,
}: SubscriptionDetailDialogProps) {
	if (!subscription && !isLoading) return null;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-2xl max-h-[85vh]">
				<DialogHeader>
					<DialogTitle>Subscription Details</DialogTitle>
					<DialogDescription>
						{isLoading ? (
							<Skeleton className="h-4 w-48" />
						) : (
							`${subscription?.userName} - ${subscription?.planName}`
						)}
					</DialogDescription>
				</DialogHeader>

				{isLoading ? (
					<div className="space-y-4 py-4">
						<Skeleton className="h-24 w-full" />
						<Skeleton className="h-24 w-full" />
						<Skeleton className="h-24 w-full" />
					</div>
				) : (
					subscription && (
						<ScrollArea className="max-h-[60vh] pr-4">
							<div className="space-y-6">
								{/* Status */}
								<div className="grid grid-cols-2 gap-4">
									<DetailRow
										label="Status"
										value={
											<Badge
												variant={getStatusBadgeVariant(subscription.status)}
												className="capitalize"
											>
												{subscription.status.replace("_", " ")}
											</Badge>
										}
									/>
									<DetailRow
										label="Plan"
										value={`${subscription.planName} (${formatCurrency(subscription.planPrice)}/${subscription.planInterval})`}
									/>
								</div>

								<Separator />

								{/* User Info */}
								<div>
									<h4 className="font-medium mb-3">User Information</h4>
									<div className="grid grid-cols-2 gap-4">
										<DetailRow label="Name" value={subscription.userName} />
										<DetailRow label="Email" value={subscription.userEmail} />
										<DetailRow
											label="User ID"
											value={<span className="font-mono text-xs">{subscription.userId}</span>}
										/>
									</div>
								</div>

								<Separator />

								{/* Billing Period */}
								<div>
									<h4 className="font-medium mb-3">Billing Period</h4>
									<div className="grid grid-cols-2 gap-4">
										<DetailRow
											label="Current Period Start"
											value={formatDate(subscription.currentPeriodStart)}
										/>
										<DetailRow
											label="Current Period End"
											value={formatDate(subscription.currentPeriodEnd)}
										/>
										{subscription.trialStart && (
											<>
												<DetailRow
													label="Trial Start"
													value={formatDate(subscription.trialStart)}
												/>
												<DetailRow label="Trial End" value={formatDate(subscription.trialEnd)} />
											</>
										)}
									</div>
								</div>

								{/* Cancellation Info */}
								{(subscription.cancelAtPeriodEnd ||
									subscription.canceledAt ||
									subscription.cancellationReason) && (
									<>
										<Separator />
										<div>
											<h4 className="font-medium mb-3">Cancellation</h4>
											<div className="grid grid-cols-2 gap-4">
												<DetailRow
													label="Cancel at Period End"
													value={subscription.cancelAtPeriodEnd ? "Yes" : "No"}
												/>
												<DetailRow
													label="Canceled At"
													value={formatDate(subscription.canceledAt)}
												/>
												{subscription.cancellationReason && (
													<div className="col-span-2">
														<DetailRow label="Reason" value={subscription.cancellationReason} />
													</div>
												)}
												{subscription.cancellationFeedback && (
													<div className="col-span-2">
														<DetailRow label="Feedback" value={subscription.cancellationFeedback} />
													</div>
												)}
											</div>
										</div>
									</>
								)}

								{/* Pause Info */}
								{(subscription.pausedAt || subscription.resumesAt) && (
									<>
										<Separator />
										<div>
											<h4 className="font-medium mb-3">Pause Status</h4>
											<div className="grid grid-cols-2 gap-4">
												<DetailRow label="Paused At" value={formatDate(subscription.pausedAt)} />
												<DetailRow label="Resumes At" value={formatDate(subscription.resumesAt)} />
											</div>
										</div>
									</>
								)}

								{/* Payment Issues */}
								{(subscription.pastDueAt || subscription.gracePeriodEndsAt) && (
									<>
										<Separator />
										<div>
											<h4 className="font-medium mb-3">Payment Status</h4>
											<div className="grid grid-cols-2 gap-4">
												<DetailRow
													label="Past Due Since"
													value={formatDate(subscription.pastDueAt)}
												/>
												<DetailRow
													label="Grace Period Ends"
													value={formatDate(subscription.gracePeriodEndsAt)}
												/>
											</div>
										</div>
									</>
								)}

								{/* External IDs */}
								{(subscription.creemSubscriptionId || subscription.creemCustomerId) && (
									<>
										<Separator />
										<div>
											<h4 className="font-medium mb-3">External References</h4>
											<div className="grid grid-cols-2 gap-4">
												<DetailRow
													label="Creem Subscription ID"
													value={
														<span className="font-mono text-xs">
															{subscription.creemSubscriptionId}
														</span>
													}
												/>
												<DetailRow
													label="Creem Customer ID"
													value={
														<span className="font-mono text-xs">
															{subscription.creemCustomerId}
														</span>
													}
												/>
											</div>
										</div>
									</>
								)}

								<Separator />

								{/* Metadata */}
								<div className="grid grid-cols-2 gap-4">
									<DetailRow label="Created" value={formatDate(subscription.createdAt)} />
									<DetailRow label="Updated" value={formatDate(subscription.updatedAt)} />
									<DetailRow
										label="Subscription ID"
										value={<span className="font-mono text-xs">{subscription.id}</span>}
									/>
								</div>
							</div>
						</ScrollArea>
					)
				)}
			</DialogContent>
		</Dialog>
	);
}
