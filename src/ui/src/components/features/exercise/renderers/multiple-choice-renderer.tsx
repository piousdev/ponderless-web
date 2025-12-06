import { Check, Circle } from "lucide-react";
import { useCallback } from "react";
import { cn } from "@/lib/utils";
import { useKeyboardShortcuts } from "../hooks/use-keyboard-shortcuts";
import type { ExerciseRendererProps } from "./renderers.types";

/**
 * Multiple choice exercise renderer.
 * Supports single and multi-select options.
 */
export function MultipleChoiceRenderer({
	exercise,
	response,
	onResponseChange,
	disabled = false,
	showFeedback = false,
}: ExerciseRendererProps) {
	const { content } = exercise;
	const options = content.options ?? [];
	const selectedIds =
		response.selectedOptionIds ?? (response.selectedOptionId ? [response.selectedOptionId] : []);

	// Determine if this is multi-select (more than one correct answer)
	const correctCount = options.filter((opt) => opt.isCorrect).length;
	const isMultiSelect = correctCount > 1;

	const handleOptionClick = useCallback(
		(optionId: string) => {
			if (disabled) return;

			if (isMultiSelect) {
				// Toggle selection for multi-select
				const newSelectedIds = selectedIds.includes(optionId)
					? selectedIds.filter((id) => id !== optionId)
					: [...selectedIds, optionId];
				onResponseChange({ ...response, selectedOptionIds: newSelectedIds });
			} else {
				// Single select
				onResponseChange({ ...response, selectedOptionId: optionId });
			}
		},
		[disabled, isMultiSelect, selectedIds, onResponseChange, response]
	);

	const isSelected = (optionId: string) => selectedIds.includes(optionId);

	// Keyboard shortcut handler
	const handleSelectByIndex = useCallback(
		(index: number) => {
			const option = options[index];
			if (index < options.length && option) {
				handleOptionClick(option.id);
			}
		},
		[options, handleOptionClick]
	);

	// Enable keyboard shortcuts (1-9 to select options)
	useKeyboardShortcuts({
		onSelectOption: handleSelectByIndex,
		enabled: !disabled && !showFeedback,
	});

	const getOptionStatus = (optionId: string) => {
		if (!showFeedback) return null;
		const option = options.find((opt) => opt.id === optionId);
		if (!option) return null;

		const selected = isSelected(optionId);
		if (option.isCorrect && selected) return "correct";
		if (option.isCorrect && !selected) return "missed";
		if (!option.isCorrect && selected) return "incorrect";
		return null;
	};

	return (
		<div className="space-y-4">
			{/* Question */}
			{content.question && (
				<p className="text-lg font-medium leading-relaxed">{content.question}</p>
			)}

			{/* Options */}
			<fieldset
				className="space-y-3 border-0 m-0 p-0"
				aria-label={isMultiSelect ? "Select all that apply" : "Select one option"}
			>
				{options.map((option, index) => {
					const selected = isSelected(option.id);
					const status = getOptionStatus(option.id);
					const shortcutKey = index < 9 ? index + 1 : null; // Keys 1-9

					return (
						<button
							key={option.id}
							type="button"
							onClick={() => handleOptionClick(option.id)}
							disabled={disabled}
							aria-pressed={selected}
							className={cn(
								"flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-all",
								"hover:border-primary/50 hover:bg-muted/50",
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								selected && "border-primary bg-primary/5",
								disabled && "cursor-not-allowed opacity-60",
								// Feedback states
								status === "correct" && "border-green-500 bg-green-50 dark:bg-green-950/30",
								status === "incorrect" && "border-red-500 bg-red-50 dark:bg-red-950/30",
								status === "missed" && "border-yellow-500 bg-yellow-50 dark:bg-yellow-950/30"
							)}
						>
							{/* Selection indicator */}
							<span
								className={cn(
									"mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
									isMultiSelect && "rounded-md",
									selected
										? "border-primary bg-primary text-primary-foreground"
										: "border-muted-foreground/40",
									status === "correct" && "border-green-500 bg-green-500",
									status === "incorrect" && "border-red-500 bg-red-500",
									status === "missed" && "border-yellow-500 bg-yellow-500"
								)}
							>
								{selected &&
									(isMultiSelect ? (
										<Check className="h-3 w-3" />
									) : (
										<Circle className="h-2 w-2 fill-current" />
									))}
							</span>

							{/* Keyboard shortcut indicator */}
							{shortcutKey && !disabled && !showFeedback && (
								<span
									className="hidden sm:flex shrink-0 h-6 w-6 items-center justify-center rounded border border-muted-foreground/20 bg-muted/50 text-xs font-medium text-muted-foreground"
									aria-hidden="true"
								>
									{shortcutKey}
								</span>
							)}

							{/* Option text */}
							<span className="flex-1">{option.text}</span>

							{/* Feedback indicator */}
							{showFeedback && status && (
								<span
									className={cn(
										"shrink-0 text-xs font-medium",
										status === "correct" && "text-green-600 dark:text-green-400",
										status === "incorrect" && "text-red-600 dark:text-red-400",
										status === "missed" && "text-yellow-600 dark:text-yellow-400"
									)}
								>
									{status === "correct" && "Correct"}
									{status === "incorrect" && "Incorrect"}
									{status === "missed" && "Correct answer"}
								</span>
							)}
						</button>
					);
				})}
			</fieldset>

			{/* Multi-select hint */}
			{isMultiSelect && !showFeedback && (
				<p className="text-sm text-muted-foreground">
					Select all that apply ({selectedIds.length} selected)
				</p>
			)}

			{/* Explanation (shown after feedback) */}
			{showFeedback && content.explanation && (
				<div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
					<p className="text-sm font-medium text-blue-900 dark:text-blue-100">Explanation</p>
					<p className="mt-1 text-sm text-blue-800 dark:text-blue-200">{content.explanation}</p>
				</div>
			)}
		</div>
	);
}
