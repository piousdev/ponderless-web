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
 * Open-ended exercise renderer.
 * Provides a textarea for written responses with word count guidance.
 */
export function OpenEndedRenderer({
	exercise,
	response,
	onResponseChange,
	disabled = false,
	showFeedback = false,
}: ExerciseRendererProps) {
	const { content } = exercise;
	const text = response.text ?? "";
	const wordCount = useMemo(() => countWords(text), [text]);

	const minWords = content.minWords ?? 0;
	const maxWords = content.maxWords ?? 0;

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
		<div className="space-y-4">
			{/* Prompt */}
			{content.prompt && (
				<div className="space-y-2">
					<p className="text-lg font-medium leading-relaxed">{content.prompt}</p>
					{content.context && <p className="text-sm text-muted-foreground">{content.context}</p>}
				</div>
			)}

			{/* Text area */}
			<div className="relative">
				<Textarea
					value={text}
					onChange={handleChange}
					disabled={disabled}
					placeholder="Type your answer here..."
					className={cn(
						"min-h-[200px] resize-y text-base leading-relaxed",
						disabled && "cursor-not-allowed opacity-60",
						showFeedback && "resize-none"
					)}
					aria-label="Your response"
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
						wordCountStatus === "ok" && "text-muted-foreground"
					)}
				>
					{wordCount} word{wordCount !== 1 ? "s" : ""}
				</span>

				{/* Word requirements */}
				{(minWords > 0 || maxWords > 0) && (
					<span className="text-muted-foreground">
						{minWords > 0 && maxWords > 0 && `${minWords}-${maxWords} words`}
						{minWords > 0 && !maxWords && `At least ${minWords} words`}
						{!minWords && maxWords > 0 && `Up to ${maxWords} words`}
					</span>
				)}
			</div>

			{/* Feedback section */}
			{showFeedback && (
				<div className="space-y-4 pt-4 border-t">
					{/* AI Feedback */}
					{exercise.content.explanation && (
						<div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
							<p className="text-sm font-medium text-blue-900 dark:text-blue-100">Model Response</p>
							<p className="mt-1 text-sm text-blue-800 dark:text-blue-200">
								{exercise.content.explanation}
							</p>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
