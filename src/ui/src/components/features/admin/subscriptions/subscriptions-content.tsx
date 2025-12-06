/**
 * SubscriptionsContent Component
 *
 * Main content component for the subscriptions admin page
 */

import { CreditCard, RefreshCw, Search } from "lucide-react";
import { useState } from "react";
import { AdminPageHeader, EmptyState } from "@/components/features/admin";
import { ErrorBoundary } from "@/components/features/common/error-boundary";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { QueryProvider } from "@/lib/query";
import {
	CancelDialog,
	ExtendDialog,
	ResumeDialog,
	SubscriptionDetailDialog,
	SubscriptionStatsCards,
	SubscriptionsList,
} from "./components";
import {
	useCancelSubscription,
	useExtendSubscription,
	usePlans,
	useResumeSubscription,
	useSubscription,
	useSubscriptionStats,
	useSubscriptions,
} from "./hooks";
import type {
	CancelSubscriptionData,
	ExtendSubscriptionData,
	ResumeSubscriptionData,
	Subscription,
	SubscriptionFilters,
	SubscriptionStatus,
	SubscriptionsContentProps,
} from "./subscriptions.types";

const STATUS_OPTIONS: readonly { value: SubscriptionStatus; label: string }[] = [
	{ value: "active", label: "Active" },
	{ value: "trialing", label: "Trialing" },
	{ value: "past_due", label: "Past Due" },
	{ value: "paused", label: "Paused" },
	{ value: "canceled", label: "Canceled" },
	{ value: "expired", label: "Expired" },
];

function SubscriptionsContentInner({ user: _user }: SubscriptionsContentProps) {
	const [filters, setFilters] = useState<SubscriptionFilters>({
		page: 1,
		limit: 25,
	});
	const [searchInput, setSearchInput] = useState("");
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [cancelSub, setCancelSub] = useState<Subscription | null>(null);
	const [extendSub, setExtendSub] = useState<Subscription | null>(null);
	const [resumeSub, setResumeSub] = useState<Subscription | null>(null);

	const {
		data: subsData,
		isLoading: subsLoading,
		refetch,
		isRefetching,
	} = useSubscriptions(filters);
	const { data: statsData, isLoading: statsLoading } = useSubscriptionStats();
	const { data: plansData } = usePlans();
	const { data: detailData, isLoading: detailLoading } = useSubscription(selectedId);

	const cancelMutation = useCancelSubscription();
	const extendMutation = useExtendSubscription();
	const resumeMutation = useResumeSubscription();

	const handleSearch = () => {
		setFilters((prev) => ({
			...prev,
			search: searchInput.trim() || undefined,
			page: 1,
		}));
	};

	const handleFilterChange = (key: keyof SubscriptionFilters, value: string | undefined) => {
		setFilters((prev) => ({
			...prev,
			[key]: value === "all" ? undefined : value,
			page: 1,
		}));
	};

	const handlePageChange = (newPage: number) => {
		setFilters((prev) => ({
			...prev,
			page: newPage,
		}));
	};

	const handleCancel = (data: CancelSubscriptionData) => {
		if (cancelSub) {
			cancelMutation.mutate(
				{ id: cancelSub.id, data },
				{
					onSuccess: () => setCancelSub(null),
				}
			);
		}
	};

	const handleExtend = (data: ExtendSubscriptionData) => {
		if (extendSub) {
			extendMutation.mutate(
				{ id: extendSub.id, data },
				{
					onSuccess: () => setExtendSub(null),
				}
			);
		}
	};

	const handleResume = (data: ResumeSubscriptionData) => {
		if (resumeSub) {
			resumeMutation.mutate(
				{ id: resumeSub.id, data },
				{
					onSuccess: () => setResumeSub(null),
				}
			);
		}
	};

	const subscriptions = subsData?.subscriptions ?? [];
	const pagination = subsData?.pagination;
	const plans = plansData?.plans ?? [];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Subscriptions"
				description="View and manage user subscriptions"
				testId="subscriptions-header"
				actions={
					<Button
						variant="outline"
						size="sm"
						onClick={() => refetch()}
						disabled={isRefetching}
						data-testid="refresh-subscriptions"
					>
						<RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
						Refresh
					</Button>
				}
			/>

			{/* Stats */}
			<SubscriptionStatsCards stats={statsData?.stats} isLoading={statsLoading} />

			{/* Filters */}
			<Card>
				<CardHeader>
					<CardTitle className="text-base">Filters</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="flex flex-wrap gap-4">
						{/* Search */}
						<div className="flex gap-2">
							<Input
								placeholder="Search by name or email..."
								value={searchInput}
								onChange={(e) => setSearchInput(e.target.value)}
								onKeyDown={(e) => e.key === "Enter" && handleSearch()}
								className="w-[250px]"
								data-testid="search-input"
							/>
							<Button variant="outline" size="icon" onClick={handleSearch}>
								<Search className="h-4 w-4" />
							</Button>
						</div>

						{/* Status filter */}
						<div className="w-[150px]">
							<Select
								value={filters.status ?? "all"}
								onValueChange={(value) => handleFilterChange("status", value)}
							>
								<SelectTrigger data-testid="filter-status">
									<SelectValue placeholder="All Statuses" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Statuses</SelectItem>
									{STATUS_OPTIONS.map((opt) => (
										<SelectItem key={opt.value} value={opt.value}>
											{opt.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{/* Plan filter */}
						<div className="w-[180px]">
							<Select
								value={filters.planId ?? "all"}
								onValueChange={(value) => handleFilterChange("planId", value)}
							>
								<SelectTrigger data-testid="filter-plan">
									<SelectValue placeholder="All Plans" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Plans</SelectItem>
									{plans.map((p) => (
										<SelectItem key={p.id} value={p.id}>
											{p.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{/* Limit */}
						<div className="w-[120px]">
							<Select
								value={String(filters.limit ?? 25)}
								onValueChange={(value) =>
									setFilters((prev) => ({ ...prev, limit: Number(value), page: 1 }))
								}
							>
								<SelectTrigger data-testid="filter-limit">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="25">25 per page</SelectItem>
									<SelectItem value="50">50 per page</SelectItem>
									<SelectItem value="100">100 per page</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* List */}
			{!subsLoading && subscriptions.length === 0 ? (
				<EmptyState
					icon={CreditCard}
					title="No subscriptions found"
					description="No subscriptions match the current filters"
				/>
			) : (
				<>
					<SubscriptionsList
						subscriptions={subscriptions}
						isLoading={subsLoading}
						onViewDetails={(sub) => setSelectedId(sub.id)}
						onCancel={setCancelSub}
						onExtend={setExtendSub}
						onResume={setResumeSub}
					/>

					{/* Pagination */}
					{pagination && pagination.totalPages > 1 && (
						<div className="flex items-center justify-between" data-testid="pagination">
							<span className="text-muted-foreground text-sm">
								Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
								{Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
								{pagination.total} subscriptions
							</span>
							<div className="flex gap-2">
								<Button
									variant="outline"
									size="sm"
									onClick={() => handlePageChange(pagination.page - 1)}
									disabled={pagination.page <= 1}
								>
									Previous
								</Button>
								<Button
									variant="outline"
									size="sm"
									onClick={() => handlePageChange(pagination.page + 1)}
									disabled={pagination.page >= pagination.totalPages}
								>
									Next
								</Button>
							</div>
						</div>
					)}
				</>
			)}

			{/* Detail Dialog */}
			<SubscriptionDetailDialog
				subscription={detailData?.subscription ?? null}
				open={!!selectedId}
				onOpenChange={(open) => !open && setSelectedId(null)}
				isLoading={detailLoading}
			/>

			{/* Action Dialogs */}
			<CancelDialog
				subscription={cancelSub}
				open={!!cancelSub}
				onOpenChange={(open) => !open && setCancelSub(null)}
				onConfirm={handleCancel}
				isPending={cancelMutation.isPending}
			/>

			<ExtendDialog
				subscription={extendSub}
				open={!!extendSub}
				onOpenChange={(open) => !open && setExtendSub(null)}
				onConfirm={handleExtend}
				isPending={extendMutation.isPending}
			/>

			<ResumeDialog
				subscription={resumeSub}
				open={!!resumeSub}
				onOpenChange={(open) => !open && setResumeSub(null)}
				onConfirm={handleResume}
				isPending={resumeMutation.isPending}
			/>
		</div>
	);
}

export function SubscriptionsContent(props: SubscriptionsContentProps) {
	return (
		<QueryProvider>
			<ErrorBoundary>
				<SubscriptionsContentInner {...props} />
			</ErrorBoundary>
		</QueryProvider>
	);
}
