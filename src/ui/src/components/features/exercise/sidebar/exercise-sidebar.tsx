"use client";

import { Info, PanelRightClose, PanelRightOpen } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type {
	ExerciseSidebarProps,
	ExerciseTypeInfo,
	SidebarContentProps,
} from "./exercise-sidebar.types";

/**
 * Exercise type display information
 */
const EXERCISE_TYPE_INFO: Record<string, ExerciseTypeInfo> = {
	multiple_choice: {
		label: "Multiple Choice",
		description: "Select the best answer",
	},
	open_ended: {
		label: "Open-Ended",
		description: "Write your analysis",
	},
	scenario: {
		label: "Scenario",
		description: "Analyze a real-world situation",
	},
	ranking: {
		label: "Ranking",
		description: "Order items by importance",
	},
	matching: {
		label: "Matching",
		description: "Connect related concepts",
	},
	reflection: {
		label: "Reflection",
		description: "Self-assessment exercise",
	},
	timed_decision: {
		label: "Timed Decision",
		description: "Decide under pressure",
	},
	guided_analysis: {
		label: "Guided Analysis",
		description: "Step-by-step investigation",
	},
	causal_analysis: {
		label: "Root Cause Analysis",
		description: "Find the underlying cause",
	},
};

/**
 * Format duration in seconds to readable string
 */
function formatDuration(seconds: number): string {
	if (!seconds || seconds <= 0) return "—";
	if (seconds < 60) return `${seconds}s`;
	const minutes = Math.ceil(seconds / 60);
	return `${minutes} min`;
}

/**
 * Format elapsed time to readable string
 */
function formatElapsedTime(seconds: number): string {
	const minutes = Math.floor(seconds / 60);
	const secs = seconds % 60;
	return `${minutes}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Get difficulty color class
 */
function getDifficultyColor(difficulty: string): string {
	switch (difficulty) {
		case "easy":
			return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
		case "medium":
			return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400";
		case "hard":
			return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
		default:
			return "bg-muted text-muted-foreground";
	}
}

/**
 * Sidebar content shared between desktop and mobile views
 *
 * Information hierarchy (top to bottom):
 * 1. Module & Progress - Context of what you're learning and where you are
 * 2. Exercise Info - Type, difficulty, time, points
 * 3. Tips - How to succeed (when available)
 */
function SidebarContent({
	exercise,
	session,
	currentIndex,
	totalExercises,
	elapsedSeconds,
}: SidebarContentProps) {
	const typeInfo = EXERCISE_TYPE_INFO[exercise.exerciseType] ?? {
		label: exercise.exerciseType,
		description: "Complete this exercise",
	};

	// Tips and glossary come directly from the database
	const tips = exercise.sidebarTips ?? [];
	const glossaryTerms = exercise.glossaryTerms ?? [];

	// Session progress calculation
	const progressPercentage = totalExercises > 0 ? ((currentIndex + 1) / totalExercises) * 100 : 0;

	return (
		<ScrollArea className="h-full">
			<div className="space-y-5 p-4">
				{/* Section 1: Module & Progress */}
				<section className="space-y-4">
					{/* Module name as header */}
					{session.module?.name && (
						<div>
							<p className="text-xs text-muted-foreground">Module</p>
							<p className="text-base font-semibold">{session.module.name}</p>
						</div>
					)}

					{/* Progress */}
					<div className="space-y-2">
						<div className="flex items-center justify-between text-sm">
							<span className="text-muted-foreground">
								Exercise {currentIndex + 1} of {totalExercises}
							</span>
							<span className="font-medium">{Math.round(progressPercentage)}%</span>
						</div>
						<Progress value={progressPercentage} className="h-2" />
						{elapsedSeconds !== undefined && (
							<p className="text-xs text-muted-foreground">
								{formatElapsedTime(elapsedSeconds)} elapsed
							</p>
						)}
					</div>
				</section>

				<hr className="border-border/50" />

				{/* Section 2: Exercise Info */}
				<section className="space-y-4">
					{/* Type */}
					<div>
						<p className="text-sm font-medium">{typeInfo.label}</p>
						<p className="text-xs text-muted-foreground">{typeInfo.description}</p>
					</div>

					{/* Stats */}
					<div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
						<Badge className={cn("capitalize", getDifficultyColor(exercise.difficulty))}>
							{exercise.difficulty}
						</Badge>
						<span className="text-muted-foreground">
							{formatDuration(exercise.estimatedDurationSeconds)}
						</span>
						<span className="text-muted-foreground">{exercise.points} pts</span>
						<span className="text-muted-foreground">Level {exercise.level}</span>
					</div>

					{/* Skills */}
					<div className="flex flex-wrap gap-1.5">
						{getSkillTags(exercise.exerciseType).map((skill) => (
							<Badge key={skill} variant="outline" className="text-xs font-normal">
								{skill}
							</Badge>
						))}
					</div>
				</section>

				{/* Section 3: Tips (only show if there are tips) */}
				{tips.length > 0 && (
					<>
						<hr className="border-border/50" />
						<section className="space-y-3">
							<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
								Tips
							</p>
							<ul className="space-y-2">
								{tips.map((tip, index) => (
									<li
										// biome-ignore lint/suspicious/noArrayIndexKey: Static tips list
										key={index}
										className="text-xs text-muted-foreground"
									>
										{tip}
									</li>
								))}
							</ul>
						</section>
					</>
				)}

				{/* Section 4: Key Terms (glossary) */}
				{glossaryTerms.length > 0 && (
					<>
						<hr className="border-border/50" />
						<section className="space-y-3">
							<p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
								Key Terms
							</p>
							<dl className="space-y-2">
								{glossaryTerms.map((item) => (
									<div key={item.term}>
										<dt className="text-xs font-medium">{item.term}</dt>
										<dd className="text-xs text-muted-foreground">{item.definition}</dd>
									</div>
								))}
							</dl>
						</section>
					</>
				)}
			</div>
		</ScrollArea>
	);
}

/**
 * Get skill tags based on exercise type
 */
function getSkillTags(exerciseType: string): readonly string[] {
	const skillMap: Record<string, readonly string[]> = {
		multiple_choice: ["Knowledge", "Recall", "Decision Making"],
		open_ended: ["Analysis", "Expression", "Critical Thinking"],
		scenario: ["Context Analysis", "Application", "Problem Solving"],
		ranking: ["Prioritization", "Comparison", "Evaluation"],
		matching: ["Pattern Recognition", "Association", "Comprehension"],
		reflection: ["Self-Awareness", "Metacognition", "Growth"],
		timed_decision: ["Quick Thinking", "Pressure Management", "Decisiveness"],
		guided_analysis: ["Systematic Thinking", "Investigation", "Methodology"],
		causal_analysis: ["Root Cause", "Systems Thinking", "Inference"],
	};
	return skillMap[exerciseType] ?? ["Critical Thinking"];
}

/**
 * Exercise sidebar component.
 * Displays exercise metadata, progress, and contextual information.
 * Responsive: desktop sidebar, mobile Sheet drawer.
 */
export function ExerciseSidebar({
	exercise,
	session,
	currentIndex,
	totalExercises,
	elapsedSeconds,
	isOpen,
	onToggle,
	className,
}: ExerciseSidebarProps) {
	const [isMobileOpen, setIsMobileOpen] = useState(false);

	const sidebarProps: SidebarContentProps = {
		exercise,
		session,
		currentIndex,
		totalExercises,
		elapsedSeconds,
	};

	return (
		<>
			{/* Desktop Sidebar - Hidden on mobile, visible on xl+ */}
			<aside
				className={cn(
					"hidden xl:block",
					"sticky top-20 h-[calc(100vh-5rem)]",
					"w-72 shrink-0 border-l bg-background",
					className
				)}
			>
				<SidebarContent {...sidebarProps} />
			</aside>

			{/* Tablet Toggle Button - Visible on lg, hidden on xl+ and mobile */}
			<div className="fixed bottom-4 right-4 z-50 hidden lg:block xl:hidden">
				<Sheet open={isOpen ?? isMobileOpen} onOpenChange={onToggle ?? setIsMobileOpen}>
					<SheetTrigger asChild>
						<Button size="icon" variant="outline" className="h-12 w-12 rounded-full shadow-lg">
							<PanelRightOpen className="h-5 w-5" />
							<span className="sr-only">Open exercise info</span>
						</Button>
					</SheetTrigger>
					<SheetContent side="right" className="w-80 p-0">
						<SheetHeader className="border-b p-4">
							<SheetTitle className="text-sm">Exercise Info</SheetTitle>
						</SheetHeader>
						<SidebarContent {...sidebarProps} />
					</SheetContent>
				</Sheet>
			</div>

			{/* Mobile Toggle Button - Visible on mobile only */}
			<div className="fixed bottom-4 right-4 z-50 lg:hidden">
				<Sheet open={isOpen ?? isMobileOpen} onOpenChange={onToggle ?? setIsMobileOpen}>
					<SheetTrigger asChild>
						<Button size="icon" variant="outline" className="h-12 w-12 rounded-full shadow-lg">
							<Info className="h-5 w-5" />
							<span className="sr-only">View exercise info</span>
						</Button>
					</SheetTrigger>
					<SheetContent side="right" className="w-[85vw] max-w-sm p-0">
						<SheetHeader className="border-b p-4">
							<SheetTitle className="text-sm">Exercise Info</SheetTitle>
						</SheetHeader>
						<SidebarContent {...sidebarProps} />
					</SheetContent>
				</Sheet>
			</div>
		</>
	);
}

/**
 * Collapsible desktop sidebar wrapper
 * Use this when you need a collapsible sidebar on desktop
 */
export function CollapsibleSidebar({
	exercise,
	session,
	currentIndex,
	totalExercises,
	elapsedSeconds,
	className,
}: Omit<ExerciseSidebarProps, "isOpen" | "onToggle">) {
	const [isCollapsed, setIsCollapsed] = useState(false);

	const sidebarProps: SidebarContentProps = {
		exercise,
		session,
		currentIndex,
		totalExercises,
		elapsedSeconds,
	};

	return (
		<aside
			className={cn(
				"hidden lg:block",
				"sticky top-20 h-[calc(100vh-5rem)]",
				"shrink-0 border-l bg-background transition-all duration-300",
				isCollapsed ? "w-12" : "w-72",
				className
			)}
		>
			{/* Collapse Toggle */}
			<Button
				size="icon"
				variant="ghost"
				className="absolute -left-3 top-4 z-10 h-6 w-6 rounded-full border bg-background shadow-sm"
				onClick={() => setIsCollapsed(!isCollapsed)}
			>
				{isCollapsed ? (
					<PanelRightOpen className="h-3 w-3" />
				) : (
					<PanelRightClose className="h-3 w-3" />
				)}
				<span className="sr-only">{isCollapsed ? "Expand sidebar" : "Collapse sidebar"}</span>
			</Button>

			{/* Content - Hidden when collapsed */}
			<div className={cn("h-full", isCollapsed && "hidden")}>
				<SidebarContent {...sidebarProps} />
			</div>
		</aside>
	);
}
