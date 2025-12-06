/**
 * AnalyticsContent - Main analytics dashboard page content
 *
 * Displays:
 * - Date range selector
 * - Tabbed interface for Users, Exercises, and Revenue analytics
 */

import { useState } from "react";
import { AdminPageHeader } from "@/components/features/admin";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QueryProvider } from "@/lib/query";
import type { AnalyticsContentProps, AnalyticsQueryParams } from "./analytics.types";
import { ExerciseAnalytics, RevenueAnalytics, UserAnalytics } from "./components";

/**
 * AnalyticsContent - Main analytics page content with QueryProvider wrapper
 */
export function AnalyticsContent({ user: _user }: AnalyticsContentProps) {
	return (
		<QueryProvider>
			<AnalyticsContentInner />
		</QueryProvider>
	);
}

function AnalyticsContentInner() {
	// Default to last 30 days
	const [dateRange] = useState<AnalyticsQueryParams>(() => {
		const to = new Date();
		const from = new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
		return {
			from: from.toISOString(),
			to: to.toISOString(),
		};
	});

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Analytics Reports"
				description="View usage, engagement, and revenue analytics"
				testId="analytics-header"
			/>

			{/* Date Range Info */}
			<div className="text-sm text-muted-foreground">
				Showing data from{" "}
				<span className="font-medium">
					{dateRange.from
						? new Date(dateRange.from).toLocaleDateString("nl-BE", {
								day: "numeric",
								month: "short",
								year: "numeric",
							})
						: "30 days ago"}
				</span>{" "}
				to{" "}
				<span className="font-medium">
					{dateRange.to
						? new Date(dateRange.to).toLocaleDateString("nl-BE", {
								day: "numeric",
								month: "short",
								year: "numeric",
							})
						: "today"}
				</span>
			</div>

			{/* Tabbed Analytics */}
			<Tabs defaultValue="users" className="space-y-6">
				<TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
					<TabsTrigger value="users">Users</TabsTrigger>
					<TabsTrigger value="exercises">Exercises</TabsTrigger>
					<TabsTrigger value="revenue">Revenue</TabsTrigger>
				</TabsList>

				<TabsContent value="users" className="space-y-6">
					<UserAnalytics params={dateRange} />
				</TabsContent>

				<TabsContent value="exercises" className="space-y-6">
					<ExerciseAnalytics params={dateRange} />
				</TabsContent>

				<TabsContent value="revenue" className="space-y-6">
					<RevenueAnalytics params={dateRange} />
				</TabsContent>
			</Tabs>
		</div>
	);
}
