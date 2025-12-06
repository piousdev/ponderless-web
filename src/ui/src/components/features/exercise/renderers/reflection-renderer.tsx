import { Lightbulb } from "lucide-react";
import { useCallback, useMemo } from "react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ExerciseRendererProps } from "./renderers.types";

/**
 * Count words in text
 */
function countWords(text: string): number {
	if (!text.trim()) return 0;
	return text.trim().split(/\s+/).length;
}

/**
 * Reflection exercise renderer.
 * Provides a guided reflection experience with prompts and introspection.
 */
export function ReflectionRenderer({
	exercise,
	response,
	onResponseChange,
	disabled = false,
	showFeedback = false,
}: ExerciseRendererProps) {
	const { content } = exercise;
	const text = response.text ?? "";
	const wordCount = useMemo(() => countWords(text), [text]);

	const minWords = content.minWords ?? 50;
	const maxWords = content.maxWords ?? 500;

	const handleChange = useCallback(
		(e: React.ChangeEvent<HTMLTextAreaElement>) => {
			onResponseChange({ ...response, text: e.target.value });
		},
		[onResponseChange, response]
	);

	// Determine word count status
	const getWordCountStatus = () => {
		if (wordCount < minWords) return "below";
		if (maxWords > 0 && wordCount > maxWords) return "above";
		return "ok";
	};

	const wordCountStatus = getWordCountStatus();

	return (
		<div className="space-y-6">
			{/* Reflection prompt */}
			{content.prompt && (
				<div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/30">
					<div className="flex items-start gap-3">
						<Lightbulb className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
						<div className="space-y-2">
							<p className="font-medium text-amber-900 dark:text-amber-100">Reflection Prompt</p>
							<p className="text-sm leading-relaxed text-amber-800 dark:text-amber-200">
								{content.prompt}
							</p>
						</div>
					</div>
				</div>
			)}

			{/* Guiding context */}
			{content.context && (
				<div className="rounded-lg border bg-muted/30 p-4">
					<p className="text-sm text-muted-foreground">{content.context}</p>
				</div>
			)}

			{/* Reflection tips */}
			{content.hints && content.hints.length > 0 && !showFeedback && (
				<div className="rounded-lg border border-dashed p-4">
					<p className="text-sm font-medium text-muted-foreground">Consider exploring:</p>
					<ul className="mt-2 space-y-1">
						{content.hints.map((hint) => (
							<li
								key={hint.slice(0, 50)}
								className="flex items-start gap-2 text-sm text-muted-foreground"
							>
								<span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-muted-foreground/50" />
								{hint}
							</li>
						))}
					</ul>
				</div>
			)}

			{/* Text area */}
			<div className="space-y-2">
				<label htmlFor="reflection-input" className="sr-only">
					Your reflection
				</label>
				<Textarea
					id="reflection-input"
					value={text}
					onChange={handleChange}
					disabled={disabled}
					placeholder="Take your time to reflect and write your thoughts..."
					className={cn(
						"min-h-[250px] resize-y text-base leading-relaxed",
						disabled && "cursor-not-allowed opacity-60",
						showFeedback && "resize-none"
					)}
					aria-describedby="word-count-info"
				/>
			</div>

			{/* Word count info */}
			<div id="word-count-info" className="flex items-center justify-between text-sm">
				<span
					className={cn(
						"tabular-nums",
						wordCountStatus === "below" && "text-yellow-600 dark:text-yellow-400",
						wordCountStatus === "above" && "text-red-600 dark:text-red-400",
						wordCountStatus === "ok" && "text-green-600 dark:text-green-400"
					)}
				>
					{wordCount} word{wordCount !== 1 ? "s" : ""}
					{wordCountStatus === "below" && ` (${minWords - wordCount} more needed)`}
					{wordCountStatus === "above" && ` (${wordCount - maxWords} over limit)`}
				</span>

				{/* Word requirements */}
				<span className="text-muted-foreground">
					{minWords}-{maxWords} words recommended
				</span>
			</div>

			{/* Progress indicator */}
			{!showFeedback && minWords > 0 && (
				<div className="space-y-1">
					<div className="h-1.5 w-full rounded-full bg-muted">
						<div
							className={cn(
								"h-full rounded-full transition-all duration-300",
								wordCount < minWords && "bg-yellow-500",
								wordCount >= minWords && wordCount <= maxWords && "bg-green-500",
								wordCount > maxWords && "bg-red-500"
							)}
							style={{
								width: `${Math.min(100, (wordCount / minWords) * 100)}%`,
							}}
						/>
					</div>
				</div>
			)}

			{/* Feedback section */}
			{showFeedback && (
				<div className="space-y-4 pt-4 border-t">
					{/* Acknowledgment */}
					<div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/30">
						<p className="text-sm font-medium text-green-900 dark:text-green-100">
							Reflection Submitted
						</p>
						<p className="mt-1 text-sm text-green-800 dark:text-green-200">
							Thank you for your thoughtful reflection. Self-reflection is a powerful tool for
							moving from thought to confident action.
						</p>
					</div>

					{/* Model response if available */}
					{content.explanation && (
						<div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
							<p className="text-sm font-medium text-blue-900 dark:text-blue-100">
								Key Points to Consider
							</p>
							<p className="mt-1 text-sm text-blue-800 dark:text-blue-200">{content.explanation}</p>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
