"use client";

import { Clock, Flame, ListChecks, TrendingUp } from "lucide-react";
import { ErrorBoundary } from "@/components/features/common";
import {
	useDailyAssignment,
	useEarnedAchievements,
	useInProgressAchievements,
	useModulesProgress,
	useStatsOverview,
	useStreak,
	useWeeklyStats,
} from "@/hooks";
import { QueryProvider } from "@/lib/query";
import {
	AchievementsPanel,
	ActivityChart,
	DailyAssignmentCard,
	KpiCard,
	ModuleProgressList,
	SkillRadar,
} from "../widgets";
import type { DashboardContentProps } from "./dashboard-content.types";

/**
 * Format seconds to hours and minutes
 */
function formatDuration(seconds: number): string {
	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	if (hours > 0) {
		return `${hours}h ${minutes}m`;
	}
	return `${minutes}m`;
}

/**
 * Dashboard content wrapper with data fetching
 */
function DashboardData({ user }: DashboardContentProps) {
	// Fetch all dashboard data
	const { data: statsData, isLoading: statsLoading } = useStatsOverview();
	const { data: streakData, isLoading: streakLoading } = useStreak();
	const { data: weeklyData, isLoading: weeklyLoading } = useWeeklyStats();
	const { data: modulesData, isLoading: modulesLoading } = useModulesProgress();
	const { data: dailyData, isLoading: dailyLoading } = useDailyAssignment();
	const { data: earnedData, isLoading: earnedLoading } = useEarnedAchievements();
	const { data: inProgressData, isLoading: inProgressLoading } = useInProgressAchievements();

	// Extract values
	const overview = statsData?.overview;
	const streak = streakData?.streak;
	const weeklyDays = weeklyData?.days;
	const modules = modulesData?.progress;
	const dailyAssignments = dailyData?.assignments;
	const earnedAchievements = earnedData?.achievements;
	const inProgressAchievements = inProgressData?.achievements;

	return (
		<div className="space-y-4 sm:space-y-6">
			{/* Welcome Section */}
			<div className="space-y-1">
				<h1 className="text-xl font-bold sm:text-2xl">
					Welcome back, {user?.name?.split(" ")[0] || "there"}!
				</h1>
				<p className="text-sm text-muted-foreground sm:text-base">
					Here&apos;s your learning progress overview
				</p>
			</div>

			{/* KPI Grid - Mobile: 2x2, Tablet: 2x2, Desktop: 4x1 */}
			<div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
				<KpiCard
					title="Total Exercises"
					value={overview?.exercises.totalCompleted ?? 0}
					description="All time"
					icon={ListChecks}
					loading={statsLoading}
				/>
				<KpiCard
					title="Average Accuracy"
					value={`${Math.round(overview?.exercises.averageScore ?? 0)}%`}
					description="Overall score"
					icon={TrendingUp}
					loading={statsLoading}
				/>
				<KpiCard
					title="Time Invested"
					value={formatDuration(overview?.time.totalSeconds ?? 0)}
					description="Total practice time"
					icon={Clock}
					loading={statsLoading}
				/>
				<KpiCard
					title="Current Streak"
					value={streak?.current ?? 0}
					description={streak?.status === "at_risk" ? "At risk!" : "days"}
					icon={Flame}
					loading={streakLoading}
				/>
			</div>

			{/* Main Content Grid - Mobile: stack, Tablet: 2 cols, Desktop: 3 cols */}
			<div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
				{/* Daily Assignment - Full width on mobile, spans row on desktop */}
				<DailyAssignmentCard
					assignments={dailyAssignments}
					loading={dailyLoading}
					className="md:col-span-2 lg:col-span-1 lg:row-span-2"
				/>

				{/* Activity Chart - Full width on mobile/tablet, 2 cols on desktop */}
				<ActivityChart data={weeklyDays} loading={weeklyLoading} className="md:col-span-2" />

				{/* Skill Radar - Full width on mobile, 2 cols on desktop */}
				<SkillRadar
					data={modules}
					loading={modulesLoading}
					className="md:col-span-2 lg:col-span-2"
				/>

				{/* Module Progress - Full width on mobile, 2 cols on desktop */}
				<ModuleProgressList
					modules={modules}
					loading={modulesLoading}
					maxItems={4}
					className="md:col-span-2 lg:col-span-2"
				/>

				{/* Achievements Panel - Full width on mobile */}
				<AchievementsPanel
					earned={earnedAchievements}
					inProgress={inProgressAchievements}
					totalEarned={earnedData?.total}
					loading={earnedLoading || inProgressLoading}
					className="md:col-span-2 lg:col-span-1"
				/>
			</div>
		</div>
	);
}

/**
 * Dashboard content with QueryProvider and ErrorBoundary wrapper
 *
 * This component is meant to be used as a React island in an Astro page
 *
 * @example
 * ```astro
 * <DashboardContent client:load user={user} />
 * ```
 */
export function DashboardContent({ user }: DashboardContentProps) {
	return (
		<ErrorBoundary>
			<QueryProvider>
				<DashboardData user={user} />
			</QueryProvider>
		</ErrorBoundary>
	);
}
