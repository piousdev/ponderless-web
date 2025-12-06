import { X } from "lucide-react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SessionProgressBar } from "../progress";
import type { SessionHeaderProps } from "./page.types";

/**
 * Session header component.
 * Shows progress bar, timer, and abandon button.
 */
export function SessionHeader({
	session,
	currentIndex,
	stepProgress,
	isPaused = false,
	onPauseToggle,
	onAbandon,
	className,
}: SessionHeaderProps) {
	const { exerciseCount, completedCount, module } = session;

	// Calculate progress
	const progress = {
		current: currentIndex + 1,
		total: exerciseCount,
		completed: completedCount,
		percentage: exerciseCount > 0 ? Math.round(((currentIndex + 1) / exerciseCount) * 100) : 0,
	};

	return (
		<header className={cn("sticky top-0 z-40 bg-background/95 backdrop-blur", className)}>
			<div className="container flex items-center gap-4 py-3">
				{/* Progress bar */}
				<div className="flex-1">
					<SessionProgressBar
						progress={progress}
						stepProgress={stepProgress}
						moduleName={module?.name ?? undefined}
						showTimer={false}
						isPaused={isPaused}
						onPauseToggle={onPauseToggle}
					/>
				</div>

				{/* Abandon button */}
				{onAbandon && (
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								className="shrink-0 text-muted-foreground hover:text-destructive"
								aria-label="Exit session"
							>
								<X className="h-5 w-5" />
							</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Exit Session?</AlertDialogTitle>
								<AlertDialogDescription>
									Your progress will be saved. You can continue this session later from where you
									left off.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>Continue Session</AlertDialogCancel>
								<AlertDialogAction onClick={onAbandon}>Exit & Save Progress</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				)}
			</div>
		</header>
	);
}
