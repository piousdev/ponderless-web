"use client";

import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { KpiCardProps } from "./kpi-card.types";

/**
 * Displays a key performance indicator with optional trend
 *
 * @example
 * ```tsx
 * <KpiCard
 *   title="Total Exercises"
 *   value={142}
 *   description="All time"
 *   icon={Target}
 *   trend={{ direction: "up", value: "+12%", label: "vs last week" }}
 * />
 * ```
 */
export function KpiCard({
	title,
	value,
	description,
	icon: Icon,
	trend,
	loading = false,
	className,
}: KpiCardProps) {
	if (loading) {
		return (
			<Card className={cn("relative overflow-hidden", className)}>
				<CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1 sm:p-6 sm:pb-2">
					<Skeleton className="h-3 w-16 sm:h-4 sm:w-24" />
					<Skeleton className="h-3 w-3 rounded sm:h-4 sm:w-4" />
				</CardHeader>
				<CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
					<Skeleton className="mb-1 h-6 w-14 sm:h-8 sm:w-20" />
					<Skeleton className="h-2 w-20 sm:h-3 sm:w-32" />
				</CardContent>
			</Card>
		);
	}

	const TrendIcon =
		trend?.direction === "up" ? ArrowUp : trend?.direction === "down" ? ArrowDown : ArrowRight;

	const trendColor =
		trend?.direction === "up"
			? "text-green-500"
			: trend?.direction === "down"
				? "text-red-500"
				: "text-muted-foreground";

	return (
		<Card className={cn("relative overflow-hidden", className)}>
			{/* Glassmorphism effect */}
			<div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />

			<CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1 sm:p-6 sm:pb-2">
				<CardTitle className="text-xs font-medium text-muted-foreground sm:text-sm">
					{title}
				</CardTitle>
				{Icon && <Icon className="h-3 w-3 text-muted-foreground sm:h-4 sm:w-4" />}
			</CardHeader>
			<CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
				<div className="text-lg font-bold tabular-nums sm:text-2xl">{value}</div>
				<div className="flex items-center gap-1 text-[10px] text-muted-foreground sm:gap-2 sm:text-xs">
					{description && <span>{description}</span>}
					{trend && (
						<span className={cn("flex items-center gap-0.5", trendColor)}>
							<TrendIcon className="h-2 w-2 sm:h-3 sm:w-3" />
							{trend.value}
							{trend.label && (
								<span className="hidden text-muted-foreground sm:inline">{trend.label}</span>
							)}
						</span>
					)}
				</div>
			</CardContent>
		</Card>
	);
}
