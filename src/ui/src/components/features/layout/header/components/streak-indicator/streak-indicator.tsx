"use client";

import { Flame, Shield, Snowflake } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile, useStreak } from "@/hooks";
import { QueryProvider } from "@/lib/query";
import { cn } from "@/lib/utils";
import type { StreakIndicatorProps } from "./streak-indicator.types";

/**
 * Inner component that uses the streak hook
 */
function StreakIndicatorInner({ initialData, compact = false }: StreakIndicatorProps) {
	const isMobile = useIsMobile();
	const { data, isLoading } = useStreak({
		initialData,
	});

	if (isLoading) {
		return (
			<div className="flex items-center gap-1.5">
				<Skeleton className={isMobile ? "h-11 w-11 rounded-full" : "h-8 w-8 rounded-full"} />
				{!compact && <Skeleton className="h-4 w-8" />}
			</div>
		);
	}

	const streak = data?.streak;
	const protection = data?.protection;

	if (!streak) {
		return null;
	}

	const currentStreak = streak.current;
	const longestStreak = streak.longest;
	const isAtRisk = streak.status === "at_risk";
	const isBroken = streak.status === "broken";
	const isProtected = protection?.hasStreakProtection;
	const freezeTokens = protection?.freezeTokensAvailable ?? 0;

	// Determine flame color based on status
	const flameColor = isBroken
		? "text-muted-foreground"
		: isAtRisk
			? "text-yellow-500"
			: "text-orange-500";

	const flameAnimation = !isBroken && currentStreak > 0 ? "animate-pulse" : "";

	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					variant="ghost"
					size="sm"
					className={cn(
						"relative flex items-center gap-1.5 px-2",
						isMobile && "h-11 min-w-11 px-2.5 text-base",
						isAtRisk && "ring-1 ring-yellow-500/50"
					)}
				>
					<Flame className={cn(isMobile ? "h-6 w-6" : "h-5 w-5", flameColor, flameAnimation)} />
					<span className="font-semibold tabular-nums">{currentStreak}</span>
					{isProtected && (
						<Shield
							className={cn(
								"absolute -right-1 -top-1 text-blue-500",
								isMobile ? "h-4 w-4" : "h-3 w-3"
							)}
						/>
					)}
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-64" align={isMobile ? "center" : "end"} collisionPadding={20}>
				<div className="space-y-3">
					<div className="flex items-center justify-between">
						<h4 className="font-semibold">Your Streak</h4>
						<Badge variant={isBroken ? "secondary" : isAtRisk ? "destructive" : "default"}>
							{isBroken ? "Broken" : isAtRisk ? "At Risk" : "Active"}
						</Badge>
					</div>

					<div className="flex items-center gap-3">
						<div className={cn("rounded-full bg-muted p-3", !isBroken && "bg-orange-500/10")}>
							<Flame className={cn("h-8 w-8", flameColor)} />
						</div>
						<div>
							<div className="text-3xl font-bold tabular-nums">{currentStreak}</div>
							<div className="text-sm text-muted-foreground">
								{currentStreak === 1 ? "day" : "days"} in a row
							</div>
						</div>
					</div>

					{longestStreak > currentStreak && (
						<div className="text-sm text-muted-foreground">
							Longest streak: <span className="font-medium">{longestStreak} days</span>
						</div>
					)}

					<div className="border-t pt-3">
						<div className="flex items-center justify-between text-sm">
							<div className="flex items-center gap-1.5">
								<Snowflake className="h-4 w-4 text-blue-400" />
								<span>Freeze Tokens</span>
							</div>
							<span className="font-medium">{freezeTokens}</span>
						</div>
						{freezeTokens > 0 && (
							<p className="mt-1 text-xs text-muted-foreground">
								Protects your streak if you miss a day
							</p>
						)}
					</div>

					{isAtRisk && (
						<div className="rounded-md bg-yellow-500/10 p-2 text-sm text-yellow-600 dark:text-yellow-400">
							Complete today&apos;s exercise to keep your streak!
						</div>
					)}
				</div>
			</PopoverContent>
		</Popover>
	);
}

/**
 * Displays the user's current streak with status indicator
 *
 * Shows a flame icon with the streak count, with visual feedback for:
 * - Active streak (orange flame)
 * - At risk streak (yellow flame with warning)
 * - Broken streak (grey flame)
 * - Protected streak (flame with shield)
 *
 * Includes its own QueryProvider for use as a standalone React island.
 *
 * @example
 * ```tsx
 * <StreakIndicator />
 * ```
 */
export function StreakIndicator(props: StreakIndicatorProps) {
	return (
		<QueryProvider showLoadingBar={false}>
			<StreakIndicatorInner {...props} />
		</QueryProvider>
	);
}
