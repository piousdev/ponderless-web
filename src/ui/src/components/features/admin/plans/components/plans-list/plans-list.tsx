/**
 * PlansList Component
 *
 * Displays a list of subscription plans with actions
 */

import { Edit2, Plus, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { AdminEmptyState, ConfirmDialog } from "@/components/features/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { useDeletePlan, usePlans, useUpdatePlan } from "../../hooks";
import type { Plan, PlansListProps } from "../../plans.types";
import { PlanCreateDialog } from "../plan-create-dialog";
import { PlanEditDialog } from "../plan-edit-dialog";

/**
 * Format price from cents to display string
 */
function formatPrice(cents: number, currency: string): string {
	const amount = cents / 100;
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: currency,
	}).format(amount);
}

/**
 * Format billing interval
 */
function formatInterval(interval: string, intervalCount: number): string {
	if (intervalCount === 1) {
		return interval === "monthly" ? "/ month" : "/ year";
	}
	return interval === "monthly" ? `/ ${intervalCount} months` : `/ ${intervalCount} years`;
}

export function PlansList({ onPlanSelect: _onPlanSelect }: PlansListProps) {
	const [createDialogOpen, setCreateDialogOpen] = useState(false);
	const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
	const [deletingPlan, setDeletingPlan] = useState<Plan | null>(null);

	const { data, isLoading, error } = usePlans({ active: "all" });
	const updatePlanMutation = useUpdatePlan();
	const deletePlanMutation = useDeletePlan();

	const handleToggleActive = (plan: Plan) => {
		updatePlanMutation.mutate({
			id: plan.id,
			data: { active: !plan.active },
		});
	};

	const handleDelete = () => {
		if (deletingPlan) {
			deletePlanMutation.mutate(deletingPlan.id, {
				onSuccess: () => setDeletingPlan(null),
			});
		}
	};

	if (isLoading) {
		return (
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div>
							<Skeleton className="h-6 w-40" />
							<Skeleton className="h-4 w-60 mt-2" />
						</div>
						<Skeleton className="h-10 w-32" />
					</div>
				</CardHeader>
				<CardContent>
					<div className="space-y-2">
						{[1, 2, 3, 4].map((i) => (
							<Skeleton key={i} className="h-16 w-full" />
						))}
					</div>
				</CardContent>
			</Card>
		);
	}

	if (error) {
		return (
			<Card>
				<CardContent className="py-8">
					<AdminEmptyState
						icon={Users}
						title="Failed to load plans"
						description="There was an error loading the subscription plans. Please try again."
					/>
				</CardContent>
			</Card>
		);
	}

	const plans = data?.data ?? [];

	return (
		<>
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div>
							<CardTitle>Subscription Plans</CardTitle>
							<CardDescription>Manage subscription plans and pricing</CardDescription>
						</div>
						<Button onClick={() => setCreateDialogOpen(true)}>
							<Plus className="mr-2 h-4 w-4" />
							Create Plan
						</Button>
					</div>
				</CardHeader>
				<CardContent>
					{plans.length === 0 ? (
						<AdminEmptyState
							icon={Users}
							title="No plans yet"
							description="Create your first subscription plan to get started."
							action={
								<Button onClick={() => setCreateDialogOpen(true)}>
									<Plus className="mr-2 h-4 w-4" />
									Create Plan
								</Button>
							}
						/>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Name</TableHead>
									<TableHead>Price</TableHead>
									<TableHead>Billing</TableHead>
									<TableHead>Subscribers</TableHead>
									<TableHead>Trial</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{plans.map((plan) => (
									<TableRow key={plan.id}>
										<TableCell>
											<div className="flex items-center gap-2">
												<span className="font-medium">{plan.name}</span>
												{plan.highlighted && <Badge variant="secondary">Featured</Badge>}
											</div>
											<span className="text-sm text-muted-foreground">{plan.slug}</span>
										</TableCell>
										<TableCell>
											<span className="font-medium">
												{formatPrice(plan.priceCents, plan.currency)}
											</span>
										</TableCell>
										<TableCell>{formatInterval(plan.interval, plan.intervalCount)}</TableCell>
										<TableCell>
											<div className="flex items-center gap-1">
												<Users className="h-4 w-4 text-muted-foreground" />
												<span>{plan.subscriberCount}</span>
											</div>
										</TableCell>
										<TableCell>
											{plan.trialDays > 0 ? (
												<Badge variant="outline">{plan.trialDays} days</Badge>
											) : (
												<span className="text-muted-foreground">-</span>
											)}
										</TableCell>
										<TableCell>
											<div className="flex items-center gap-2">
												<Switch
													checked={plan.active}
													onCheckedChange={() => handleToggleActive(plan)}
													disabled={updatePlanMutation.isPending}
												/>
												<span className="text-sm">{plan.active ? "Active" : "Inactive"}</span>
											</div>
										</TableCell>
										<TableCell className="text-right">
											<div className="flex items-center justify-end gap-2">
												<Button variant="ghost" size="icon" onClick={() => setEditingPlan(plan)}>
													<Edit2 className="h-4 w-4" />
													<span className="sr-only">Edit</span>
												</Button>
												<Button
													variant="ghost"
													size="icon"
													onClick={() => setDeletingPlan(plan)}
													disabled={plan.subscriberCount > 0}
												>
													<Trash2 className="h-4 w-4" />
													<span className="sr-only">Delete</span>
												</Button>
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<PlanCreateDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />

			<PlanEditDialog
				plan={editingPlan}
				open={!!editingPlan}
				onOpenChange={(open) => !open && setEditingPlan(null)}
			/>

			<ConfirmDialog
				open={!!deletingPlan}
				onOpenChange={(open) => !open && setDeletingPlan(null)}
				title="Archive Plan"
				description={`Are you sure you want to archive "${deletingPlan?.name}"? This will deactivate the plan and prevent new subscriptions.`}
				confirmText="Archive"
				onConfirm={handleDelete}
				isLoading={deletePlanMutation.isPending}
			/>
		</>
	);
}
