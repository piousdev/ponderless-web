"use client";

import { BookOpen, ChevronRight, GraduationCap, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { MilestoneBadge, ModuleProgressData } from "@/lib/api";
import { cn } from "@/lib/utils";
import type {
	ModuleProgressCardProps,
	ModuleProgressListProps,
} from "./module-progress-card.types";

/**
 * Milestone badge display names
 */
const milestoneBadgeNames: Record<MilestoneBadge, string> = {
	foundation: "Foundation",
	developing: "Developing",
	proficient: "Proficient",
	mastery: "Mastery",
};

/**
 * Get the highest reached milestone
 */
function getHighestMilestone(progress: ModuleProgressData): MilestoneBadge | null {
	const { milestonesReached } = progress;
	if (milestonesReached.level10) return "mastery";
	if (milestonesReached.level9) return "proficient";
	if (milestonesReached.level6) return "developing";
	if (milestonesReached.level3) return "foundation";
	return null;
}

/**
 * Single module progress card
 */
export function ModuleProgressCard({
	progress,
	compact = false,
	className,
}: ModuleProgressCardProps) {
	const { module, currentLevel, levelProgress, exercisesCompleted, status } = progress;
	const milestone = getHighestMilestone(progress);
	const progressPercent = (currentLevel / 10) * 100 + (levelProgress / 10) * 10;

	return (
		<div
			className={cn(
				"flex items-center gap-2 rounded-lg border p-2 transition-colors hover:bg-muted/50 sm:gap-3 sm:p-3",
				className
			)}
		>
			{/* Module icon */}
			<div
				className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm sm:h-10 sm:w-10 sm:text-lg"
				style={{ backgroundColor: module.color ? `${module.color}20` : "hsl(var(--muted))" }}
			>
				{module.icon || <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />}
			</div>

			{/* Content */}
			<div className="min-w-0 flex-1">
				<div className="flex items-center gap-1.5 sm:gap-2">
					<p className="truncate text-xs font-medium sm:text-sm">{module.name}</p>
					{milestone && (
						<Badge
							variant="outline"
							className="hidden shrink-0 text-[10px] sm:inline-flex sm:text-xs"
						>
							<Star className="mr-0.5 h-2 w-2 sm:mr-1 sm:h-3 sm:w-3" />
							{milestoneBadgeNames[milestone]}
						</Badge>
					)}
				</div>
				{!compact && (
					<div className="mt-1 sm:mt-1.5">
						<div className="flex items-center justify-between text-[10px] text-muted-foreground sm:text-xs">
							<span>Level {currentLevel}</span>
							<span>{exercisesCompleted} exercises</span>
						</div>
						<Progress value={progressPercent} className="mt-0.5 h-1 sm:mt-1 sm:h-1.5" />
					</div>
				)}
			</div>

			{/* Status indicator */}
			{status === "completed" && (
				<GraduationCap className="h-4 w-4 shrink-0 text-green-500 sm:h-5 sm:w-5" />
			)}
		</div>
	);
}

/**
 * List of module progress cards
 *
 * @example
 * ```tsx
 * <ModuleProgressList modules={modulesProgress} maxItems={4} />
 * ```
 */
export function ModuleProgressList({
	modules,
	loading = false,
	maxItems = 6,
	className,
}: ModuleProgressListProps) {
	if (loading) {
		return (
			<Card className={className}>
				<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
					<Skeleton className="h-4 w-28 sm:h-5 sm:w-32" />
				</CardHeader>
				<CardContent className="space-y-2 p-4 pt-0 sm:p-6 sm:pt-0">
					{Array.from({ length: 3 }).map((_, i) => (
						<div
							key={`skeleton-${i.toString()}`}
							className="flex items-center gap-2 rounded-lg border p-2 sm:gap-3 sm:p-3"
						>
							<Skeleton className="h-8 w-8 rounded-lg sm:h-10 sm:w-10" />
							<div className="flex-1 space-y-1.5 sm:space-y-2">
								<Skeleton className="h-3 w-24 sm:h-4 sm:w-32" />
								<Skeleton className="h-1.5 w-full sm:h-2" />
							</div>
						</div>
					))}
				</CardContent>
			</Card>
		);
	}

	const displayModules = modules?.slice(0, maxItems) ?? [];
	const hasModules = displayModules.length > 0;

	// Sort by activity: in_progress first, then by level
	const sortedModules = [...displayModules].sort((a, b) => {
		if (a.status === "in_progress" && b.status !== "in_progress") return -1;
		if (b.status === "in_progress" && a.status !== "in_progress") return 1;
		return b.currentLevel - a.currentLevel;
	});

	return (
		<Card className={className}>
			<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
				<CardTitle className="flex items-center gap-2 text-sm font-medium sm:text-base">
					<GraduationCap className="h-3 w-3 sm:h-4 sm:w-4" />
					Module Progress
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-1.5 p-4 pt-0 sm:space-y-2 sm:p-6 sm:pt-0">
				{!hasModules ? (
					<div className="flex flex-col items-center justify-center py-4 text-center sm:py-6">
						<BookOpen className="mb-2 h-6 w-6 text-muted-foreground/50 sm:h-8 sm:w-8" />
						<p className="text-xs text-muted-foreground sm:text-sm">No progress yet</p>
						<p className="text-[10px] text-muted-foreground/70 sm:text-xs">
							Start practicing to see your progress
						</p>
					</div>
				) : (
					sortedModules.map((module) => (
						<ModuleProgressCard key={module.moduleId} progress={module} />
					))
				)}
			</CardContent>
			{hasModules && (
				<CardFooter className="p-4 pt-0 sm:p-6 sm:pt-0">
					<Button
						variant="ghost"
						size="sm"
						className="h-8 w-full text-xs sm:h-9 sm:text-sm"
						asChild
					>
						<a href="/modules">
							View all modules
							<ChevronRight className="ml-1 h-3 w-3 sm:h-4 sm:w-4" />
						</a>
					</Button>
				</CardFooter>
			)}
		</Card>
	);
}
