/**
 * ExerciseDetailContent - Exercise detail page content
 *
 * Displays exercise details, statistics, and management actions.
 */

import {
	ArrowLeft,
	BarChart3,
	BookOpen,
	Calendar,
	Check,
	Clock,
	Copy,
	FileText,
	Pencil,
	Send,
	Target,
	Trash2,
	Users,
	X,
	Zap,
} from "lucide-react";
import { useState } from "react";
import { AdminPageHeader, AdminStatCard } from "@/components/features/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryProvider } from "@/lib/query";
import type { Difficulty, ExerciseDetailProps, ExerciseType, ScoringType } from "./exercises.types";
import {
	useDeleteExercise,
	useDuplicateExercise,
	useExercise,
	useExerciseStats,
	usePublishExercise,
} from "./hooks";

/**
 * Exercise type display labels
 */
const exerciseTypeLabels: Record<ExerciseType, string> = {
	multiple_choice: "Multiple Choice",
	matching: "Matching",
	ranking: "Ranking",
	timed_decision: "Timed Decision",
	open_ended: "Open Ended",
	causal_analysis: "Causal Analysis",
	guided_analysis: "Guided Analysis",
	scenario: "Scenario",
};

/**
 * Difficulty badge variants
 */
const difficultyVariants: Record<Difficulty, "default" | "secondary" | "destructive" | "outline"> =
	{
		easy: "outline",
		medium: "secondary",
		hard: "destructive",
	};

/**
 * Scoring type labels
 */
const scoringTypeLabels: Record<ScoringType, string> = {
	binary: "Binary (Pass/Fail)",
	partial: "Partial Credit",
	rubric: "Rubric-based",
	ai: "AI Evaluated",
	ai_evaluated: "AI Evaluated",
};

/**
 * Format duration in seconds to readable format
 */
function formatDuration(seconds: number | null): string {
	if (seconds === null) return "—";
	if (seconds < 60) return `${seconds}s`;
	const minutes = Math.floor(seconds / 60);
	const remainingSeconds = seconds % 60;
	return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
}

/**
 * Inner content component with hooks
 */
function ExerciseDetailInner({ exerciseId }: ExerciseDetailProps) {
	const [showStats, setShowStats] = useState(false);

	const { data: exercise, isLoading: exerciseLoading } = useExercise(exerciseId);
	const { data: statsData, isLoading: statsLoading } = useExerciseStats(exerciseId);
	const deleteMutation = useDeleteExercise();
	const publishMutation = usePublishExercise();
	const duplicateMutation = useDuplicateExercise();

	// Note: exercise is returned directly (apiClient unwraps { success, data } responses)
	const stats = statsData?.data;

	const handleDelete = () => {
		if (!exercise) return;
		if (!confirm("Are you sure you want to delete this exercise?")) {
			return;
		}
		deleteMutation.mutate(
			{ exerciseId: exercise.id },
			{
				onSuccess: () => {
					window.location.href = "/admin/exercises";
				},
			}
		);
	};

	const handlePublish = () => {
		if (!exercise) return;
		publishMutation.mutate(exercise.id);
	};

	const handleDuplicate = () => {
		if (!exercise) return;
		duplicateMutation.mutate(exercise.id, {
			onSuccess: (data) => {
				window.location.href = `/admin/exercises/${data.data.id}`;
			},
		});
	};

	if (exerciseLoading) {
		return (
			<div className="space-y-6">
				<Skeleton className="h-8 w-64" />
				<div className="grid gap-4 md:grid-cols-4">
					{[1, 2, 3, 4].map((i) => (
						<Skeleton key={i} className="h-32" />
					))}
				</div>
				<Skeleton className="h-64" />
			</div>
		);
	}

	if (!exercise) {
		return (
			<div className="py-12 text-center">
				<p className="text-muted-foreground">Exercise not found</p>
				<Button variant="outline" className="mt-4" asChild>
					<a href="/admin/exercises">
						<ArrowLeft className="mr-2 h-4 w-4" />
						Back to Exercises
					</a>
				</Button>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title={exercise.title}
				description={exercise.description || exercise.instructionsShort || undefined}
				breadcrumbs={[
					{ label: "Admin", href: "/admin" },
					{ label: "Exercises", href: "/admin/exercises" },
					{ label: exercise.title },
				]}
				actions={
					<div className="flex gap-2">
						<Button variant="outline" onClick={() => setShowStats(!showStats)}>
							<BarChart3 className="mr-2 h-4 w-4" />
							{showStats ? "Hide Stats" : "View Stats"}
						</Button>
						<Button
							variant="outline"
							onClick={handleDuplicate}
							disabled={duplicateMutation.isPending}
						>
							<Copy className="mr-2 h-4 w-4" />
							Duplicate
						</Button>
						{!exercise.publishedAt && (
							<Button
								variant="outline"
								onClick={handlePublish}
								disabled={publishMutation.isPending}
							>
								<Send className="mr-2 h-4 w-4" />
								Publish
							</Button>
						)}
						<Button variant="outline" onClick={() => alert("Edit dialog coming soon")}>
							<Pencil className="mr-2 h-4 w-4" />
							Edit
						</Button>
						<Button
							variant="destructive"
							onClick={handleDelete}
							disabled={deleteMutation.isPending}
						>
							<Trash2 className="mr-2 h-4 w-4" />
							Delete
						</Button>
					</div>
				}
				testId="exercise-detail-header"
			/>

			{/* Exercise Info Card */}
			<Card>
				<CardHeader>
					<div className="flex items-start justify-between">
						<div>
							<CardTitle className="flex items-center gap-2">
								{exercise.title}
								{exercise.active ? (
									<Badge variant="outline" className="border-green-200 bg-green-50 text-green-600">
										<Check className="mr-1 h-3 w-3" />
										Active
									</Badge>
								) : (
									<Badge variant="outline" className="border-gray-200 bg-gray-50 text-gray-500">
										<X className="mr-1 h-3 w-3" />
										Inactive
									</Badge>
								)}
								{exercise.publishedAt && (
									<Badge variant="secondary">
										<Send className="mr-1 h-3 w-3" />
										Published
									</Badge>
								)}
							</CardTitle>
							<CardDescription className="mt-1 flex items-center gap-3">
								<span>Slug: {exercise.slug}</span>
								<span className="text-muted-foreground">•</span>
								<a
									href={`/admin/modules/${exercise.moduleId}`}
									className="text-primary hover:underline"
								>
									{exercise.moduleName}
								</a>
							</CardDescription>
						</div>
						<div className="flex gap-2">
							<Badge variant="outline">{exerciseTypeLabels[exercise.exerciseType]}</Badge>
							<Badge variant={difficultyVariants[exercise.difficulty]} className="capitalize">
								{exercise.difficulty}
							</Badge>
						</div>
					</div>
				</CardHeader>
				<CardContent className="space-y-4">
					{exercise.description && (
						<div>
							<h4 className="mb-1 font-medium text-sm">Description</h4>
							<p className="text-muted-foreground text-sm">{exercise.description}</p>
						</div>
					)}
					{exercise.instructions && (
						<div>
							<h4 className="mb-1 font-medium text-sm">Instructions</h4>
							<p className="text-muted-foreground text-sm">{exercise.instructions}</p>
						</div>
					)}
				</CardContent>
			</Card>

			{/* Stats Cards */}
			<div className="grid gap-4 md:grid-cols-4">
				<AdminStatCard
					label="Level"
					value={`Level ${exercise.level}`}
					icon={Target}
					testId="stat-level"
				/>
				<AdminStatCard
					label="Points"
					value={exercise.points.toString()}
					icon={Zap}
					testId="stat-points"
				/>
				<AdminStatCard
					label="Completions"
					value={exercise.completionCount.toLocaleString()}
					icon={Users}
					testId="stat-completions"
				/>
				<AdminStatCard
					label="Avg Score"
					value={exercise.averageScore ? `${exercise.averageScore.toFixed(1)}%` : "—"}
					icon={BarChart3}
					testId="stat-avg-score"
				/>
			</div>

			{/* Detailed Stats (toggleable) */}
			{showStats && (
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<BarChart3 className="h-5 w-5" />
							Performance Statistics
						</CardTitle>
						<CardDescription>Detailed analytics for this exercise</CardDescription>
					</CardHeader>
					<CardContent>
						{statsLoading ? (
							<div className="space-y-4">
								<Skeleton className="h-32 w-full" />
								<Skeleton className="h-32 w-full" />
							</div>
						) : stats ? (
							<div className="space-y-6">
								{/* Overview Stats */}
								<div className="grid gap-4 md:grid-cols-4">
									<div className="rounded-lg border p-4">
										<p className="text-muted-foreground text-sm">Total Attempts</p>
										<p className="text-2xl font-bold">
											{stats.overview.totalAttempts.toLocaleString()}
										</p>
									</div>
									<div className="rounded-lg border p-4">
										<p className="text-muted-foreground text-sm">Completion Rate</p>
										<p className="text-2xl font-bold">
											{stats.overview.completionRate.toFixed(1)}%
										</p>
									</div>
									<div className="rounded-lg border p-4">
										<p className="text-muted-foreground text-sm">Average Score</p>
										<p className="text-2xl font-bold">
											{stats.overview.averageScore?.toFixed(1) ?? "—"}%
										</p>
									</div>
									<div className="rounded-lg border p-4">
										<p className="text-muted-foreground text-sm">Avg Duration</p>
										<p className="text-2xl font-bold">
											{formatDuration(stats.overview.averageDurationSeconds)}
										</p>
									</div>
								</div>

								{/* Score Distribution */}
								{stats.scoreDistribution.length > 0 && (
									<div>
										<h4 className="mb-3 font-medium">Score Distribution</h4>
										<div className="flex items-end gap-2" style={{ height: 120 }}>
											{stats.scoreDistribution.map((bucket) => {
												const maxCount = Math.max(...stats.scoreDistribution.map((b) => b.count));
												const heightPercent = maxCount > 0 ? (bucket.count / maxCount) * 100 : 0;
												return (
													<div
														key={bucket.range}
														className="flex flex-1 flex-col items-center gap-1"
													>
														<div
															className="w-full rounded-t bg-primary/80"
															style={{
																height: `${heightPercent}%`,
																minHeight: bucket.count > 0 ? 4 : 0,
															}}
														/>
														<span className="text-muted-foreground text-xs">{bucket.range}</span>
														<span className="text-muted-foreground text-xs">{bucket.count}</span>
													</div>
												);
											})}
										</div>
									</div>
								)}

								{/* Recent Attempts */}
								{stats.recentAttempts.length > 0 && (
									<div>
										<h4 className="mb-3 font-medium">Recent Attempts</h4>
										<div className="rounded-lg border">
											<table className="w-full text-sm">
												<thead>
													<tr className="border-b bg-muted/50">
														<th className="px-4 py-2 text-left font-medium">User ID</th>
														<th className="px-4 py-2 text-left font-medium">Score</th>
														<th className="px-4 py-2 text-left font-medium">Duration</th>
														<th className="px-4 py-2 text-left font-medium">Date</th>
													</tr>
												</thead>
												<tbody>
													{stats.recentAttempts.slice(0, 5).map((attempt) => (
														<tr key={attempt.id} className="border-b last:border-0">
															<td className="px-4 py-2 font-mono text-xs">
																{attempt.userId.slice(0, 8)}...
															</td>
															<td className="px-4 py-2">
																{attempt.score !== null ? `${attempt.score}%` : "—"}
															</td>
															<td className="px-4 py-2">
																{formatDuration(attempt.durationSeconds)}
															</td>
															<td className="px-4 py-2 text-muted-foreground">
																{new Date(attempt.createdAt).toLocaleDateString()}
															</td>
														</tr>
													))}
												</tbody>
											</table>
										</div>
									</div>
								)}
							</div>
						) : (
							<p className="text-muted-foreground">No statistics available</p>
						)}
					</CardContent>
				</Card>
			)}

			{/* Exercise Details */}
			<div className="grid gap-6 md:grid-cols-2">
				{/* Configuration */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-base">
							<FileText className="h-4 w-4" />
							Configuration
						</CardTitle>
					</CardHeader>
					<CardContent>
						<dl className="space-y-3 text-sm">
							<div className="flex justify-between">
								<dt className="text-muted-foreground">Scoring Type</dt>
								<dd className="font-medium">{scoringTypeLabels[exercise.scoringType]}</dd>
							</div>
							<div className="flex justify-between">
								<dt className="text-muted-foreground">Difficulty Score</dt>
								<dd className="font-medium">{exercise.difficultyScore}/10</dd>
							</div>
							<div className="flex justify-between">
								<dt className="text-muted-foreground">Est. Duration</dt>
								<dd className="font-medium">{formatDuration(exercise.estimatedDurationSeconds)}</dd>
							</div>
							<div className="flex justify-between">
								<dt className="text-muted-foreground">AI Evaluation</dt>
								<dd>
									{exercise.aiEvaluationEnabled ? (
										<Badge
											variant="outline"
											className="border-green-200 bg-green-50 text-green-600"
										>
											Enabled
										</Badge>
									) : (
										<Badge variant="outline">Disabled</Badge>
									)}
								</dd>
							</div>
							<div className="flex justify-between">
								<dt className="text-muted-foreground">Extended Mode</dt>
								<dd>
									{exercise.hasExtendedMode ? (
										<Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-600">
											Available
										</Badge>
									) : (
										<Badge variant="outline">Not Available</Badge>
									)}
								</dd>
							</div>
							<div className="flex justify-between">
								<dt className="text-muted-foreground">Integration Exercise</dt>
								<dd>
									{exercise.isIntegrationExercise ? (
										<Badge variant="secondary">Yes</Badge>
									) : (
										<Badge variant="outline">No</Badge>
									)}
								</dd>
							</div>
						</dl>
					</CardContent>
				</Card>

				{/* Metadata */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-base">
							<BookOpen className="h-4 w-4" />
							Content & Tags
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						{exercise.tags && exercise.tags.length > 0 && (
							<div>
								<h4 className="mb-2 text-muted-foreground text-sm">Tags</h4>
								<div className="flex flex-wrap gap-1">
									{exercise.tags.map((tag) => (
										<Badge key={tag} variant="outline" className="text-xs">
											{tag}
										</Badge>
									))}
								</div>
							</div>
						)}
						{exercise.biasTypes && exercise.biasTypes.length > 0 && (
							<div>
								<h4 className="mb-2 text-muted-foreground text-sm">Bias Types</h4>
								<div className="flex flex-wrap gap-1">
									{exercise.biasTypes.map((bias) => (
										<Badge key={bias} variant="secondary" className="text-xs">
											{bias}
										</Badge>
									))}
								</div>
							</div>
						)}
						{exercise.sidebarTips && exercise.sidebarTips.length > 0 && (
							<div>
								<h4 className="mb-2 text-muted-foreground text-sm">Sidebar Tips</h4>
								<ul className="list-inside list-disc space-y-1 text-muted-foreground text-sm">
									{exercise.sidebarTips.map((tip) => (
										<li key={tip}>{tip}</li>
									))}
								</ul>
							</div>
						)}
						{exercise.glossaryTerms && exercise.glossaryTerms.length > 0 && (
							<div>
								<h4 className="mb-2 text-muted-foreground text-sm">Glossary Terms</h4>
								<div className="flex flex-wrap gap-1">
									{exercise.glossaryTerms.map((glossaryTerm) => (
										<Badge
											key={glossaryTerm.term}
											variant="outline"
											className="text-xs"
											title={glossaryTerm.definition}
										>
											{glossaryTerm.term}
										</Badge>
									))}
								</div>
							</div>
						)}
						{!exercise.tags?.length &&
							!exercise.biasTypes?.length &&
							!exercise.sidebarTips?.length &&
							!exercise.glossaryTerms?.length && (
								<p className="text-muted-foreground text-sm">No tags or content metadata</p>
							)}
					</CardContent>
				</Card>
			</div>

			{/* Timestamps */}
			<div className="flex flex-wrap gap-6 text-muted-foreground text-sm">
				<div className="flex items-center gap-2">
					<Calendar className="h-4 w-4" />
					<span>Created: {new Date(exercise.createdAt).toLocaleDateString()}</span>
				</div>
				<div className="flex items-center gap-2">
					<Clock className="h-4 w-4" />
					<span>Updated: {new Date(exercise.updatedAt).toLocaleDateString()}</span>
				</div>
				{exercise.publishedAt && (
					<div className="flex items-center gap-2">
						<Send className="h-4 w-4" />
						<span>Published: {new Date(exercise.publishedAt).toLocaleDateString()}</span>
					</div>
				)}
			</div>
		</div>
	);
}

/**
 * ExerciseDetailContent component - Wraps content in QueryProvider
 */
export function ExerciseDetailContent({ exerciseId }: ExerciseDetailProps) {
	return (
		<QueryProvider>
			<ExerciseDetailInner exerciseId={exerciseId} />
		</QueryProvider>
	);
}
