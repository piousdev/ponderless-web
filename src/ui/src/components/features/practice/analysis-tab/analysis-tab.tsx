import { CheckCircle2, Clock, History, PlayCircle, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useExerciseSessions, useExercises } from "@/hooks";
import { cn } from "@/lib/utils";
import { PremiumLock } from "../premium-lock";
import type { AnalysisTabProps } from "./analysis-tab.types";

/**
 * Analysis exercise card component
 */
function AnalysisCard({
	id,
	title,
	description,
	exerciseType,
	estimatedDurationSeconds,
	difficulty,
}: {
	readonly id: string;
	readonly title: string;
	readonly description: string | null;
	readonly exerciseType: string;
	readonly estimatedDurationSeconds: number;
	readonly difficulty: string;
}) {
	const durationMinutes = Math.ceil(estimatedDurationSeconds / 60);
	const typeLabel = exerciseType === "causal_analysis" ? "Root Cause" : "Guided";

	return (
		<Card className="group transition-shadow hover:shadow-md">
			<CardHeader className="p-4 pb-2">
				<div className="flex items-start justify-between gap-2">
					<CardTitle className="text-sm font-medium">{title}</CardTitle>
					<Badge variant="secondary" className="shrink-0 text-xs">
						{typeLabel}
					</Badge>
				</div>
				{description && (
					<CardDescription className="line-clamp-2 text-xs">{description}</CardDescription>
				)}
			</CardHeader>
			<CardContent className="p-4 pt-2">
				<div className="mb-3 flex items-center gap-3 text-xs text-muted-foreground">
					<span className="flex items-center gap-1">
						<Clock className="h-3 w-3" />
						{durationMinutes} min
					</span>
					<Badge variant="outline" className="text-xs capitalize">
						{difficulty}
					</Badge>
				</div>
				<Button size="sm" variant="outline" className="w-full" asChild>
					<a href={`/practice/exercise/${id}?entry=analysis`}>
						<PlayCircle className="mr-2 h-3 w-3" />
						Start Analysis
					</a>
				</Button>
			</CardContent>
		</Card>
	);
}

/**
 * Loading skeleton for analysis cards
 */
function AnalysisCardSkeleton() {
	return (
		<Card>
			<CardHeader className="p-4 pb-2">
				<div className="flex items-start justify-between">
					<Skeleton className="h-4 w-32" />
					<Skeleton className="h-5 w-16" />
				</div>
				<Skeleton className="mt-1 h-3 w-full" />
			</CardHeader>
			<CardContent className="p-4 pt-2">
				<div className="mb-3 flex gap-3">
					<Skeleton className="h-3 w-12" />
					<Skeleton className="h-5 w-14" />
				</div>
				<Skeleton className="h-8 w-full" />
			</CardContent>
		</Card>
	);
}

/**
 * Format a date relative to now
 */
function formatRelativeDate(dateString: string): string {
	const date = new Date(dateString);
	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

	if (diffDays === 0) return "Today";
	if (diffDays === 1) return "Yesterday";
	if (diffDays < 7) return `${diffDays} days ago`;
	if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
	return date.toLocaleDateString();
}

/**
 * Format duration in seconds to a readable string
 */
function formatDuration(seconds: number | null): string {
	if (!seconds) return "—";
	if (seconds < 60) return `${seconds}s`;
	const minutes = Math.floor(seconds / 60);
	const remainingSeconds = seconds % 60;
	if (minutes < 60) {
		return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
	}
	const hours = Math.floor(minutes / 60);
	const remainingMinutes = minutes % 60;
	return `${hours}h ${remainingMinutes}m`;
}

/**
 * Analysis history card component
 */
function HistoryCard({
	id,
	completedAt,
	totalDurationSeconds,
	totalScore,
}: {
	readonly id: string;
	readonly completedAt: string | null;
	readonly totalDurationSeconds: number | null;
	readonly totalScore: number | null;
}) {
	return (
		<Card className="group transition-shadow hover:shadow-md">
			<CardContent className="flex items-center justify-between p-4">
				<div className="flex items-center gap-3">
					<div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
						<CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
					</div>
					<div>
						<p className="text-sm font-medium">
							{completedAt ? formatRelativeDate(completedAt) : "In progress"}
						</p>
						<div className="flex items-center gap-2 text-xs text-muted-foreground">
							<span className="flex items-center gap-1">
								<Clock className="h-3 w-3" />
								{formatDuration(totalDurationSeconds)}
							</span>
							{totalScore !== null && (
								<Badge variant="outline" className="text-xs">
									{totalScore}%
								</Badge>
							)}
						</div>
					</div>
				</div>
				<Button size="sm" variant="ghost" asChild>
					<a href={`/practice/session/${id}/review`}>View</a>
				</Button>
			</CardContent>
		</Card>
	);
}

/**
 * Analysis tab content component.
 * Shows available analysis exercises for premium users or upgrade prompt for free users.
 */
export function AnalysisTab({ isPremium, className }: AnalysisTabProps) {
	// Fetch analysis exercises (both causal_analysis and guided_analysis types)
	// Note: API currently supports single type filter, so we fetch all and filter client-side
	const { data, isLoading } = useExercises({
		limit: 50,
		enabled: isPremium,
	});

	// Fetch completed analysis sessions for history
	const { data: historyData, isLoading: historyLoading } = useExerciseSessions({
		entryPoint: "analysis",
		status: "completed",
		limit: 5,
		enabled: isPremium,
	});

	// Filter for analysis types
	const analysisExercises = data?.exercises.filter(
		(e) => e.exerciseType === "causal_analysis" || e.exerciseType === "guided_analysis"
	);

	if (!isPremium) {
		return (
			<div className={cn("space-y-4", className)}>
				<div className="space-y-1">
					<h2 className="text-base font-semibold sm:text-lg">Deep Analysis</h2>
					<p className="text-sm text-muted-foreground">
						AI-powered analysis tools for deeper insights into your thinking patterns
					</p>
				</div>
				<PremiumLock
					title="Unlock Analysis Tools"
					description="Get access to Root Cause Analysis and Guided Analysis tools that provide personalized insights into your decision-making patterns."
					className="max-w-md"
				/>
			</div>
		);
	}

	const sessions = historyData?.sessions ?? [];

	return (
		<div className={cn("space-y-6", className)}>
			{/* Available Analysis Section */}
			<div className="space-y-4">
				<div className="space-y-1">
					<h2 className="text-base font-semibold sm:text-lg">Deep Analysis</h2>
					<p className="text-sm text-muted-foreground">
						AI-powered analysis tools for deeper insights into your thinking patterns
					</p>
				</div>

				{isLoading ? (
					<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{Array.from({ length: 3 }).map((_, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: Static skeleton list
							<AnalysisCardSkeleton key={i} />
						))}
					</div>
				) : analysisExercises && analysisExercises.length > 0 ? (
					<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{analysisExercises.map((exercise) => (
							<AnalysisCard
								key={exercise.id}
								id={exercise.id}
								title={exercise.title}
								description={exercise.description}
								exerciseType={exercise.exerciseType}
								estimatedDurationSeconds={exercise.estimatedDurationSeconds}
								difficulty={exercise.difficulty}
							/>
						))}
					</div>
				) : (
					<Card className="p-6 text-center">
						<Search className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
						<p className="text-sm text-muted-foreground">No analysis exercises available yet</p>
					</Card>
				)}
			</div>

			{/* Analysis History Section */}
			<div className="space-y-3">
				<div className="flex items-center gap-2">
					<History className="h-4 w-4 text-muted-foreground" />
					<h3 className="text-sm font-medium">Recent Analysis</h3>
				</div>

				{historyLoading ? (
					<div className="space-y-2">
						{Array.from({ length: 2 }).map((_, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: Static skeleton list
							<Skeleton key={i} className="h-16 w-full" />
						))}
					</div>
				) : sessions.length > 0 ? (
					<div className="space-y-2">
						{sessions.map((session) => (
							<HistoryCard
								key={session.id}
								id={session.id}
								completedAt={session.completedAt}
								totalDurationSeconds={session.totalDurationSeconds}
								totalScore={session.totalScore}
							/>
						))}
					</div>
				) : (
					<p className="text-sm text-muted-foreground">
						No analysis history yet. Complete an analysis to see your history here.
					</p>
				)}
			</div>
		</div>
	);
}
