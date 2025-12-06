import { TopProgressBar } from "@/components/features/progress";
import { cn } from "@/lib/utils";
import type { ShellProps } from "./shell.types";

/**
 * Shell component for the onboarding flow.
 * Features top progress bar and section/question info.
 */
export function Shell({ sections, position, children, className }: ShellProps) {
	const { sectionIndex, questionIndex } = position;
	const _currentSection = sections[sectionIndex];

	// Calculate total progress across all sections/questions
	const totalQuestions = sections.reduce((sum, s) => sum + s.questions.length, 0);
	const completedQuestions =
		sections.slice(0, sectionIndex).reduce((sum, s) => sum + s.questions.length, 0) + questionIndex;
	const progressPercentage = totalQuestions > 0 ? (completedQuestions / totalQuestions) * 100 : 0;

	return (
		<div className={cn("min-h-screen", className)}>
			{/* Fixed top progress bar */}
			<TopProgressBar progress={progressPercentage} />

			{/* Main content area */}
			<div className="flex min-h-screen flex-col items-center justify-center p-4 pt-8 sm:p-6 md:p-8">
				<div className="w-full max-w-xl">
					{/* Question content */}
					{children}
				</div>
			</div>
		</div>
	);
}
