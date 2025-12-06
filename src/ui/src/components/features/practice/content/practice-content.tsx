"use client";

import { BookOpen, Brain, Clock, Dumbbell, Layers, PlayCircle, Route } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ErrorBoundary } from "@/components/features/common";
import { DailyAssignmentCard } from "@/components/features/dashboard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isPremiumUser, useDailyAssignment, useModulesProgress, useSubscription } from "@/hooks";
import { QueryProvider } from "@/lib/query";
import { AnalysisTab } from "../analysis-tab";
import type { PracticeContentProps } from "./practice-content.types";

/**
 * Module card for practice selection
 */
function ModuleCard({
	name,
	description,
	exerciseCount,
	completedCount,
	slug,
}: {
	readonly name: string;
	readonly description?: string;
	readonly exerciseCount: number;
	readonly completedCount: number;
	readonly slug: string;
}) {
	const progress = exerciseCount > 0 ? Math.round((completedCount / exerciseCount) * 100) : 0;

	return (
		<Card className="group transition-shadow hover:shadow-md">
			<CardHeader className="p-4 pb-2">
				<div className="flex items-start justify-between">
					<CardTitle className="text-sm font-medium">{name}</CardTitle>
					<Badge variant="outline" className="text-xs">
						{progress}%
					</Badge>
				</div>
				{description && (
					<CardDescription className="line-clamp-2 text-xs">{description}</CardDescription>
				)}
			</CardHeader>
			<CardContent className="p-4 pt-2">
				<div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
					<Route className="h-3 w-3" />
					<span>
						{completedCount} / {exerciseCount} exercises
					</span>
				</div>
				<Button size="sm" variant="outline" className="w-full" asChild>
					<a href={`/practice/module/${slug}`}>
						<PlayCircle className="mr-2 h-3 w-3" />
						Practice
					</a>
				</Button>
			</CardContent>
		</Card>
	);
}

/**
 * Loading skeleton for module cards
 */
function ModuleCardSkeleton() {
	return (
		<Card>
			<CardHeader className="p-4 pb-2">
				<Skeleton className="h-4 w-24" />
				<Skeleton className="mt-1 h-3 w-full" />
			</CardHeader>
			<CardContent className="p-4 pt-2">
				<Skeleton className="mb-3 h-3 w-20" />
				<Skeleton className="h-8 w-full" />
			</CardContent>
		</Card>
	);
}

/**
 * Exercises tab content (current daily + modules)
 */
function ExercisesTabContent() {
	const { data: dailyData, isLoading: dailyLoading } = useDailyAssignment();
	const { data: modulesData, isLoading: modulesLoading } = useModulesProgress();

	const dailyAssignments = dailyData?.assignments;
	const modules = modulesData?.progress;

	return (
		<div className="space-y-6">
			{/* Daily Practice Section */}
			<section className="space-y-3">
				<div className="flex items-center gap-2">
					<Clock className="h-4 w-4 text-primary" />
					<h2 className="text-base font-semibold sm:text-lg">Today&apos;s Practice</h2>
				</div>
				<DailyAssignmentCard
					assignments={dailyAssignments}
					loading={dailyLoading}
					className="max-w-md"
				/>
			</section>

			{/* Module Practice Section */}
			<section className="space-y-3">
				<div className="flex items-center gap-2">
					<Layers className="h-4 w-4 text-primary" />
					<h2 className="text-base font-semibold sm:text-lg">Practice by Module</h2>
				</div>
				<p className="text-sm text-muted-foreground">
					Focus on specific skills across generation, analysis, and execution
				</p>

				{modulesLoading ? (
					<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{Array.from({ length: 6 }).map((_, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: Static skeleton list
							<ModuleCardSkeleton key={i} />
						))}
					</div>
				) : modules && modules.length > 0 ? (
					<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{modules.map((progress) => (
							<ModuleCard
								key={progress.moduleId}
								name={progress.module.name}
								description={progress.module.description}
								exerciseCount={progress.exercisesAvailable}
								completedCount={progress.exercisesCompleted}
								slug={progress.module.slug}
							/>
						))}
					</div>
				) : (
					<Card className="p-6 text-center">
						<BookOpen className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
						<p className="text-sm text-muted-foreground">No modules available yet</p>
					</Card>
				)}
			</section>
		</div>
	);
}

/**
 * Get initial tab from URL search params
 */
function getInitialTab(): "exercises" | "analysis" {
	if (typeof window === "undefined") return "exercises";
	const params = new URLSearchParams(window.location.search);
	const tab = params.get("tab");
	return tab === "analysis" ? "analysis" : "exercises";
}

/**
 * Practice page data component with hooks
 */
function PracticeData(_props: PracticeContentProps) {
	const [activeTab, setActiveTab] = useState<"exercises" | "analysis">(getInitialTab);
	const { data: subscriptionData } = useSubscription();
	const isPremium = isPremiumUser(subscriptionData);

	// Sync tab with URL
	const handleTabChange = useCallback((value: string) => {
		const tab = value as "exercises" | "analysis";
		setActiveTab(tab);

		// Update URL without full page reload
		const url = new URL(window.location.href);
		if (tab === "exercises") {
			url.searchParams.delete("tab");
		} else {
			url.searchParams.set("tab", tab);
		}
		window.history.replaceState({}, "", url.toString());
	}, []);

	// Handle initial URL params on mount
	useEffect(() => {
		setActiveTab(getInitialTab());
	}, []);

	return (
		<div className="space-y-6">
			{/* Page Header */}
			<div className="space-y-1">
				<h1 className="text-xl font-bold sm:text-2xl">Practice</h1>
				<p className="text-sm text-muted-foreground sm:text-base">
					Build mastery from thought to action with daily exercises
				</p>
			</div>

			{/* Tabs */}
			<Tabs value={activeTab} onValueChange={handleTabChange}>
				<TabsList>
					<TabsTrigger value="exercises" className="gap-2">
						<Dumbbell className="h-4 w-4" />
						Exercises
					</TabsTrigger>
					<TabsTrigger value="analysis" className="gap-2">
						<Brain className="h-4 w-4" />
						Analysis
						{!isPremium && (
							<Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0">
								Premium
							</Badge>
						)}
					</TabsTrigger>
				</TabsList>

				<TabsContent value="exercises" className="mt-6">
					<ExercisesTabContent />
				</TabsContent>

				<TabsContent value="analysis" className="mt-6">
					<AnalysisTab isPremium={isPremium} />
				</TabsContent>
			</Tabs>
		</div>
	);
}

/**
 * Practice content with QueryProvider and ErrorBoundary wrapper
 *
 * This component is meant to be used as a React island in an Astro page
 *
 * @example
 * ```astro
 * <PracticeContent client:load user={user} />
 * ```
 */
export function PracticeContent({ user }: PracticeContentProps) {
	return (
		<ErrorBoundary>
			<QueryProvider>
				<PracticeData user={user} />
			</QueryProvider>
		</ErrorBoundary>
	);
}
