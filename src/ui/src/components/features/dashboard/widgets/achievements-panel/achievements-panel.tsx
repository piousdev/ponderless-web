"use client";

import { ChevronRight, Lock, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserAchievement } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { AchievementsPanelProps } from "./achievements-panel.types";

/**
 * Single achievement item display
 */
function AchievementItem({
	achievement,
	isEarned,
}: {
	readonly achievement: UserAchievement;
	readonly isEarned: boolean;
}) {
	const { achievement: def, progress, progressTarget } = achievement;
	const progressPercent = (progress / progressTarget) * 100;

	return (
		<div
			className={cn(
				"flex items-center gap-2 rounded-lg p-1.5 transition-colors sm:gap-3 sm:p-2",
				isEarned ? "bg-primary/5" : "hover:bg-muted/50"
			)}
		>
			<div
				className={cn(
					"flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm sm:h-10 sm:w-10 sm:text-lg",
					isEarned ? "bg-primary/10" : "bg-muted"
				)}
			>
				{def.secret && !isEarned ? (
					<Lock className="h-3 w-3 text-muted-foreground sm:h-4 sm:w-4" />
				) : (
					<span>{def.icon}</span>
				)}
			</div>
			<div className="min-w-0 flex-1">
				<div className="flex items-center gap-1.5 sm:gap-2">
					<p
						className={cn(
							"truncate text-xs font-medium sm:text-sm",
							!isEarned && "text-muted-foreground"
						)}
					>
						{def.secret && !isEarned ? "Secret Achievement" : def.name}
					</p>
					{isEarned && (
						<Badge variant="secondary" className="text-[10px] sm:text-xs">
							Earned
						</Badge>
					)}
				</div>
				{!isEarned && !def.secret && (
					<div className="mt-0.5 sm:mt-1">
						<Progress value={progressPercent} className="h-0.5 sm:h-1" />
						<p className="mt-0.5 text-[10px] text-muted-foreground sm:text-xs">
							{progress} / {progressTarget}
						</p>
					</div>
				)}
				{isEarned && (
					<p className="text-[10px] text-muted-foreground sm:text-xs">+{def.points} points</p>
				)}
			</div>
		</div>
	);
}

/**
 * Displays recent achievements and in-progress achievements
 *
 * @example
 * ```tsx
 * <AchievementsPanel
 *   earned={earnedAchievements}
 *   inProgress={inProgressAchievements}
 *   totalEarned={42}
 * />
 * ```
 */
export function AchievementsPanel({
	earned,
	inProgress,
	totalEarned = 0,
	loading = false,
	maxItems = 3,
	className,
}: AchievementsPanelProps) {
	if (loading) {
		return (
			<Card className={className}>
				<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
					<Skeleton className="h-4 w-24 sm:h-5 sm:w-28" />
				</CardHeader>
				<CardContent className="space-y-2 p-4 pt-0 sm:space-y-3 sm:p-6 sm:pt-0">
					{Array.from({ length: maxItems }).map((_, i) => (
						<div key={`skeleton-${i.toString()}`} className="flex items-center gap-2 sm:gap-3">
							<Skeleton className="h-8 w-8 rounded-full sm:h-10 sm:w-10" />
							<div className="flex-1 space-y-1">
								<Skeleton className="h-3 w-20 sm:h-4 sm:w-24" />
								<Skeleton className="h-1.5 w-full sm:h-2" />
							</div>
						</div>
					))}
				</CardContent>
			</Card>
		);
	}

	const earnedItems = earned?.slice(0, maxItems) ?? [];
	const inProgressItems = inProgress?.slice(0, maxItems - earnedItems.length) ?? [];
	const hasAchievements = earnedItems.length > 0 || inProgressItems.length > 0;

	return (
		<Card className={className}>
			<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
				<CardTitle className="flex items-center justify-between text-sm font-medium sm:text-base">
					<span className="flex items-center gap-2">
						<Trophy className="h-3 w-3 sm:h-4 sm:w-4" />
						Achievements
					</span>
					{totalEarned > 0 && (
						<Badge variant="secondary" className="text-[10px] sm:text-xs">
							{totalEarned} earned
						</Badge>
					)}
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-1 p-4 pt-0 sm:p-6 sm:pt-0">
				{!hasAchievements ? (
					<div className="flex flex-col items-center justify-center py-4 text-center sm:py-6">
						<Trophy className="mb-2 h-6 w-6 text-muted-foreground/50 sm:h-8 sm:w-8" />
						<p className="text-xs text-muted-foreground sm:text-sm">No achievements yet</p>
						<p className="text-[10px] text-muted-foreground/70 sm:text-xs">
							Complete exercises to earn your first badge
						</p>
					</div>
				) : (
					<>
						{earnedItems.map((achievement) => (
							<AchievementItem key={achievement.achievementId} achievement={achievement} isEarned />
						))}
						{inProgressItems.map((achievement) => (
							<AchievementItem
								key={achievement.achievementId}
								achievement={achievement}
								isEarned={false}
							/>
						))}
					</>
				)}
			</CardContent>
			{hasAchievements && (
				<CardFooter className="p-4 pt-0 sm:p-6 sm:pt-0">
					<Button
						variant="ghost"
						size="sm"
						className="h-8 w-full text-xs sm:h-9 sm:text-sm"
						asChild
					>
						<a href="/achievements">
							View all achievements
							<ChevronRight className="ml-1 h-3 w-3 sm:h-4 sm:w-4" />
						</a>
					</Button>
				</CardFooter>
			)}
		</Card>
	);
}
