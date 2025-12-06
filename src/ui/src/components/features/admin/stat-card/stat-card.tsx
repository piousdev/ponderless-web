import { TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AdminStatCardProps } from "./stat-card.types";

/**
 * Admin stat card for displaying metrics with optional trend indicator.
 *
 * Features:
 * - Large value display
 * - Optional icon
 * - Trend indicator (up/down/neutral)
 * - Loading skeleton state
 * - Clickable (onClick or href)
 *
 * @example
 * ```tsx
 * <AdminStatCard
 *   label="Total Users"
 *   value="12,345"
 *   icon={Users}
 *   trend="up"
 *   trendValue="+12%"
 *   trendLabel="vs last month"
 * />
 * ```
 */
export function AdminStatCard({
	label,
	value,
	icon: Icon,
	trend,
	trendValue,
	trendLabel,
	isLoading = false,
	onClick,
	href,
	footer,
	className,
	testId = "admin-stat-card",
}: AdminStatCardProps) {
	const isClickable = !!(onClick || href);

	const trendColors = {
		up: "text-green-600 dark:text-green-400",
		down: "text-red-600 dark:text-red-400",
		neutral: "text-muted-foreground",
	};

	const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : null;

	const content = (
		<Card
			className={cn(isClickable && "cursor-pointer transition-colors hover:bg-muted/50", className)}
			data-testid={testId}
		>
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
				<CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
				{Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
			</CardHeader>
			<CardContent>
				{isLoading ? (
					<div className="space-y-2">
						<Skeleton className="h-8 w-24" />
						{(trend || footer) && <Skeleton className="h-4 w-32" />}
					</div>
				) : (
					<>
						<div className="text-2xl font-bold">{value}</div>
						{(trend || trendValue) && (
							<div className="flex items-center gap-1 pt-1">
								{TrendIcon && trend && <TrendIcon className={cn("h-4 w-4", trendColors[trend])} />}
								{trendValue && (
									<span className={cn("text-sm font-medium", trend && trendColors[trend])}>
										{trendValue}
									</span>
								)}
								{trendLabel && <span className="text-sm text-muted-foreground">{trendLabel}</span>}
							</div>
						)}
						{footer && <div className="pt-2">{footer}</div>}
					</>
				)}
			</CardContent>
		</Card>
	);

	if (href) {
		return (
			<a href={href} className="block" onClick={onClick}>
				{content}
			</a>
		);
	}

	if (onClick) {
		return (
			<button type="button" onClick={onClick} className="w-full text-left">
				{content}
			</button>
		);
	}

	return content;
}
