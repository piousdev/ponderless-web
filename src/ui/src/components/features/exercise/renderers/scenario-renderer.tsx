import { BookOpen, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ExerciseRendererProps } from "./renderers.types";

/**
 * Scenario exercise renderer.
 * Presents a scenario/context with a question to analyze.
 */
export function ScenarioRenderer({
	exercise,
	response,
	onResponseChange,
	disabled = false,
	showFeedback = false,
}: ExerciseRendererProps) {
	const { content } = exercise;
	const [isContextExpanded, setIsContextExpanded] = useState(true);
	const text = response.text ?? "";

	const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
		onResponseChange({ ...response, text: e.target.value });
	};

	return (
		<div className="space-y-6">
			{/* Scenario context */}
			{content.scenario && (
				<div className="rounded-lg border bg-muted/30">
					{/* Context header */}
					<button
						type="button"
						onClick={() => setIsContextExpanded(!isContextExpanded)}
						className="flex w-full items-center justify-between p-4 text-left hover:bg-muted/50"
						aria-expanded={isContextExpanded}
						aria-controls="scenario-context"
					>
						<div className="flex items-center gap-2">
							<BookOpen className="h-5 w-5 text-muted-foreground" />
							<span className="font-medium">Scenario</span>
						</div>
						{isContextExpanded ? (
							<ChevronUp className="h-5 w-5 text-muted-foreground" />
						) : (
							<ChevronDown className="h-5 w-5 text-muted-foreground" />
						)}
					</button>

					{/* Context content */}
					{isContextExpanded && (
						<div id="scenario-context" className="border-t px-4 pb-4 pt-2">
							<p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
								{content.scenario}
							</p>

							{/* Additional context if provided */}
							{content.context && (
								<div className="mt-4 rounded-md bg-muted/50 p-3">
									<p className="text-xs font-medium uppercase text-muted-foreground/70">
										Additional Context
									</p>
									<p className="mt-1 text-sm text-muted-foreground">{content.context}</p>
								</div>
							)}
						</div>
					)}
				</div>
			)}

			{/* Question/Prompt */}
			{(content.question || content.prompt) && (
				<div className="space-y-2">
					<p className="text-lg font-medium leading-relaxed">
						{content.question ?? content.prompt}
					</p>
				</div>
			)}

			{/* Multiple choice options (if provided) */}
			{content.options && content.options.length > 0 ? (
				<fieldset className="space-y-3 border-0 m-0 p-0" aria-label="Select your answer">
					{content.options.map((option) => {
						const selected = response.selectedOptionId === option.id;
						const isCorrect = showFeedback && option.isCorrect;
						const isIncorrect = showFeedback && selected && !option.isCorrect;

						return (
							<button
								key={option.id}
								type="button"
								onClick={() =>
									!disabled && onResponseChange({ ...response, selectedOptionId: option.id })
								}
								disabled={disabled}
								aria-pressed={selected}
								className={cn(
									"flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-all",
									"hover:border-primary/50 hover:bg-muted/50",
									"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
									selected && "border-primary bg-primary/5",
									disabled && "cursor-not-allowed opacity-60",
									isCorrect && "border-green-500 bg-green-50 dark:bg-green-950/30",
									isIncorrect && "border-red-500 bg-red-50 dark:bg-red-950/30"
								)}
							>
								<span
									className={cn(
										"mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
										selected ? "border-primary bg-primary" : "border-muted-foreground/40",
										isCorrect && "border-green-500 bg-green-500",
										isIncorrect && "border-red-500 bg-red-500"
									)}
								>
									{selected && <span className="h-2 w-2 rounded-full bg-primary-foreground" />}
								</span>
								<span className="flex-1">{option.text}</span>
							</button>
						);
					})}
				</fieldset>
			) : (
				/* Text response for open scenarios */
				<div className="space-y-2">
					<Textarea
						value={text}
						onChange={handleChange}
						disabled={disabled}
						placeholder="Analyze the scenario and provide your response..."
						className={cn(
							"min-h-[150px] resize-y text-base leading-relaxed",
							disabled && "cursor-not-allowed opacity-60"
						)}
						aria-label="Your analysis"
					/>
				</div>
			)}

			{/* Explanation (shown after feedback) */}
			{showFeedback && content.explanation && (
				<div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
					<p className="text-sm font-medium text-blue-900 dark:text-blue-100">Analysis</p>
					<p className="mt-1 text-sm whitespace-pre-line text-blue-800 dark:text-blue-200">
						{content.explanation}
					</p>
				</div>
			)}
		</div>
	);
}
