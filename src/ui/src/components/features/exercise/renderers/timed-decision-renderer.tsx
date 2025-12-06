import { AlertTriangle, Circle, Clock } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useKeyboardShortcuts } from "../hooks/use-keyboard-shortcuts";
import type { ExerciseRendererProps } from "./renderers.types";

/**
 * Format seconds into MM:SS format
 */
function formatTime(seconds: number): string {
	const mins = Math.floor(seconds / 60);
	const secs = seconds % 60;
	return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Timed decision exercise renderer.
 * Presents options with a countdown timer for quick decision-making.
 */
export function TimedDecisionRenderer({
	exercise,
	response,
	onResponseChange,
	disabled = false,
	showFeedback = false,
}: ExerciseRendererProps) {
	const { content } = exercise;
	const options = content.options ?? [];
	const timeLimitSeconds = content.timeLimitSeconds ?? 30;

	const [timeRemaining, setTimeRemaining] = useState(timeLimitSeconds);
	const [hasStarted, setHasStarted] = useState(false);
	const [decisionMadeAt, setDecisionMadeAt] = useState<number | null>(
		response.decisionMadeAt ?? null
	);
	const startTimeRef = useRef<number | null>(null);
	const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

	const selectedId = response.selectedOptionId;
	const isTimedOut = timeRemaining <= 0 && !selectedId;

	// Start timer on first interaction
	const startTimer = useCallback(() => {
		if (hasStarted || disabled || showFeedback) return;

		setHasStarted(true);
		startTimeRef.current = Date.now();

		timerRef.current = setInterval(() => {
			setTimeRemaining((prev) => {
				if (prev <= 1) {
					if (timerRef.current) {
						clearInterval(timerRef.current);
					}
					return 0;
				}
				return prev - 1;
			});
		}, 1000);
	}, [hasStarted, disabled, showFeedback]);

	// Clean up timer
	useEffect(() => {
		return () => {
			if (timerRef.current) {
				clearInterval(timerRef.current);
			}
		};
	}, []);

	// Handle option selection
	const handleSelect = useCallback(
		(optionId: string) => {
			if (disabled || showFeedback || selectedId) return;

			// Start timer if not started
			if (!hasStarted) {
				startTimer();
			}

			// Stop timer
			if (timerRef.current) {
				clearInterval(timerRef.current);
			}

			// Calculate decision time
			const now = Date.now();
			const decisionTime = startTimeRef.current ? Math.round(now - startTimeRef.current) : 0;

			setDecisionMadeAt(decisionTime);
			onResponseChange({
				...response,
				selectedOptionId: optionId,
				decisionMadeAt: decisionTime,
			});
		},
		[disabled, showFeedback, selectedId, hasStarted, startTimer, onResponseChange, response]
	);

	// Keyboard shortcut handler
	const handleSelectByIndex = useCallback(
		(index: number) => {
			const option = options[index];
			if (index < options.length && option) {
				handleSelect(option.id);
			}
		},
		[options, handleSelect]
	);

	// Enable keyboard shortcuts (1-9 to select options)
	useKeyboardShortcuts({
		onSelectOption: handleSelectByIndex,
		enabled: !disabled && !showFeedback && !selectedId,
	});

	// Get option status for feedback
	const getOptionStatus = (optionId: string) => {
		if (!showFeedback) return null;
		const option = options.find((opt) => opt.id === optionId);
		if (!option) return null;

		const selected = selectedId === optionId;
		if (option.isCorrect && selected) return "correct";
		if (option.isCorrect && !selected) return "missed";
		if (!option.isCorrect && selected) return "incorrect";
		return null;
	};

	// Timer urgency level
	const urgencyLevel = timeRemaining <= 5 ? "critical" : timeRemaining <= 10 ? "warning" : "normal";

	return (
		<div className="space-y-6">
			{/* Timer display */}
			{!showFeedback && (
				<div className="rounded-lg border bg-muted/30 p-4">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-2">
							<Clock
								className={cn(
									"h-5 w-5",
									urgencyLevel === "critical" && "text-red-500 animate-pulse",
									urgencyLevel === "warning" && "text-yellow-500",
									urgencyLevel === "normal" && "text-muted-foreground"
								)}
							/>
							<span className="text-sm font-medium text-muted-foreground">
								{hasStarted ? "Time remaining" : "Click any option to start"}
							</span>
						</div>
						<span
							className={cn(
								"font-mono text-2xl font-bold tabular-nums",
								urgencyLevel === "critical" && "text-red-500",
								urgencyLevel === "warning" && "text-yellow-500",
								urgencyLevel === "normal" && "text-foreground"
							)}
						>
							{formatTime(timeRemaining)}
						</span>
					</div>

					{hasStarted && (
						<Progress
							value={(timeRemaining / timeLimitSeconds) * 100}
							className={cn(
								"mt-3 h-2",
								urgencyLevel === "critical" && "[&>div]:bg-red-500",
								urgencyLevel === "warning" && "[&>div]:bg-yellow-500"
							)}
						/>
					)}
				</div>
			)}

			{/* Time's up message */}
			{isTimedOut && !showFeedback && (
				<div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950/30">
					<AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
					<p className="text-sm font-medium text-red-800 dark:text-red-200">
						Time's up! You can still make a selection, but your response time has been recorded.
					</p>
				</div>
			)}

			{/* Question */}
			{content.question && (
				<p className="text-lg font-medium leading-relaxed">{content.question}</p>
			)}

			{/* Scenario context */}
			{content.scenario && (
				<div className="rounded-lg border bg-muted/30 p-4">
					<p className="text-sm text-muted-foreground">{content.scenario}</p>
				</div>
			)}

			{/* Options */}
			<fieldset className="space-y-3 border-0 m-0 p-0" aria-label="Make your decision">
				{options.map((option, index) => {
					const selected = selectedId === option.id;
					const status = getOptionStatus(option.id);
					const shortcutKey = index < 9 ? index + 1 : null;
					const showShortcut = !disabled && !showFeedback && !selectedId;

					return (
						<button
							key={option.id}
							type="button"
							onClick={() => handleSelect(option.id)}
							disabled={disabled || (showFeedback && !selected)}
							aria-pressed={selected}
							className={cn(
								"flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-all",
								!selectedId && "hover:border-primary/50 hover:bg-muted/50",
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								selected && "border-primary bg-primary/5",
								(disabled || selectedId) && !selected && "cursor-not-allowed opacity-60",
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
									selected
										? "border-primary bg-primary text-primary-foreground"
										: "border-muted-foreground/40",
									status === "correct" && "border-green-500 bg-green-500",
									status === "incorrect" && "border-red-500 bg-red-500",
									status === "missed" && "border-yellow-500 bg-yellow-500"
								)}
							>
								{selected && <Circle className="h-2 w-2 fill-current" />}
							</span>

							{/* Keyboard shortcut indicator */}
							{shortcutKey && showShortcut && (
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

			{/* Decision time feedback */}
			{showFeedback && decisionMadeAt !== null && (
				<div className="rounded-lg border border-muted bg-muted/30 p-4">
					<p className="text-sm text-muted-foreground">
						Decision made in{" "}
						<span className="font-medium text-foreground">
							{(decisionMadeAt / 1000).toFixed(1)} seconds
						</span>
					</p>
				</div>
			)}

			{/* Explanation */}
			{showFeedback && content.explanation && (
				<div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
					<p className="text-sm font-medium text-blue-900 dark:text-blue-100">Analysis</p>
					<p className="mt-1 text-sm text-blue-800 dark:text-blue-200">{content.explanation}</p>
				</div>
			)}
		</div>
	);
}
