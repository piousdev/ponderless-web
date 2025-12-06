import { CheckCircle2, ChevronRight, Quote, Send, Sparkles, Target } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { AttemptResponse, StepResponse } from "../exercise.types";
import type { ExerciseRendererProps } from "./renderers.types";

/**
 * localStorage key for persisting causal analysis state during errors
 */
const STORAGE_KEY_PREFIX = "ponderless:causal-analysis:";

/**
 * Answer classification from AI analysis
 */
type AnswerClassification =
	| "brief"
	| "detailed"
	| "uncertain"
	| "human_error"
	| "systemic"
	| "assumption_based";

/**
 * Response type for AI question generation
 */
interface GenerateQuestionResponse {
	readonly question: string;
	readonly answerClassification: AnswerClassification;
	readonly suggestsRootCause: boolean;
	readonly reasoning: string;
}

/**
 * A direct quote from the user's responses
 */
interface UserQuote {
	readonly text: string;
	readonly stepNumber: number;
}

/**
 * Response type for AI summary generation
 */
interface GenerateSummaryResponse {
	readonly reasoning: string;
	readonly rootCause: string;
	readonly insight: string;
	readonly countermeasure: string;
	readonly verificationQuestion: string;
	readonly confidenceLevel: "high" | "medium" | "low";
	/** Personalization: Key phrases quoted from user's responses */
	readonly userQuotes: readonly UserQuote[];
	/** Personalization: Patterns observed in the user's thinking */
	readonly observedPatterns: readonly string[];
	/** Personalization: What the user did well in this analysis */
	readonly acknowledgment: string;
	/** Personalization: A specific micro-action to take today */
	readonly microAction: string;
}

/**
 * Chip suggestions with their expanded full sentences.
 */
const CHIP_EXPANSIONS: Record<string, string> = {
	"I jump to conclusions":
		"I often jump to conclusions without gathering enough evidence or considering alternative explanations",
	"I struggle with decisions":
		"I struggle to make important decisions because I get overwhelmed by options or fear making the wrong choice",
	"I fall for confirmation bias":
		"I tend to seek out information that confirms what I already believe while ignoring contradicting evidence",
	"My arguments lack structure":
		"My arguments often lack clear structure and I struggle to present my reasoning logically and persuasively",
};

/**
 * Human-readable labels for answer classifications
 */
const CLASSIFICATION_LABELS: Record<AnswerClassification, string> = {
	brief: "Brief answer - tell me more",
	detailed: "Good detail provided",
	uncertain: "Let's explore further",
	human_error: "Looking for systemic cause",
	systemic: "Approaching root cause",
	assumption_based: "What evidence supports this?",
};

/**
 * Causal Analysis exercise renderer.
 * Guides users through adaptive root cause analysis with AI-generated contextual questions.
 */
export function CausalAnalysisRenderer({
	exercise,
	response,
	onResponseChange,
	disabled = false,
}: ExerciseRendererProps) {
	const { content } = exercise;
	const steps = content.steps ?? [];
	const stepResponses = response.stepResponses ?? [];
	const currentStepIndex = response.currentStepIndex ?? 0;

	// Storage key for this specific exercise
	const storageKey = `${STORAGE_KEY_PREFIX}${exercise.id}`;

	// Track if we've restored from localStorage to avoid overwriting
	const hasRestoredRef = useRef(false);

	// Default max steps from exercise or 7
	const maxSteps = steps.length > 0 ? steps.length : 7;

	// Input state for current step
	const [inputText, setInputText] = useState("");
	const [isGeneratingQuestion, setIsGeneratingQuestion] = useState(false);
	const [currentAiQuestion, setCurrentAiQuestion] = useState<string | null>(null);
	const [lastClassification, setLastClassification] = useState<AnswerClassification | null>(null);
	const [suggestsRootCause, setSuggestsRootCause] = useState(false);
	const [aiError, setAiError] = useState<string | null>(null);

	// Summary state
	const [summary, setSummary] = useState<GenerateSummaryResponse | null>(null);
	const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
	const [summaryError, setSummaryError] = useState<string | null>(null);

	// Restore state from localStorage on mount (handles error boundary recovery)
	useEffect(() => {
		if (hasRestoredRef.current) return;

		try {
			const savedState = localStorage.getItem(storageKey);
			if (savedState && stepResponses.length === 0) {
				const parsed = JSON.parse(savedState) as AttemptResponse;
				if (parsed.stepResponses && parsed.stepResponses.length > 0) {
					// Restore saved progress
					onResponseChange(parsed);
					hasRestoredRef.current = true;
				}
			}
		} catch {
			// Ignore localStorage errors
		}

		hasRestoredRef.current = true;
	}, [storageKey, stepResponses.length, onResponseChange]);

	// Persist state to localStorage when stepResponses changes
	useEffect(() => {
		if (stepResponses.length > 0) {
			try {
				localStorage.setItem(storageKey, JSON.stringify(response));
			} catch {
				// Ignore localStorage errors (quota exceeded, etc.)
			}
		}
	}, [storageKey, response, stepResponses.length]);

	// Current step data
	const currentStep = steps[currentStepIndex];
	const isFirstStep = currentStepIndex === 0;
	const isComplete =
		stepResponses.length >= maxSteps || (suggestsRootCause && stepResponses.length >= 3);

	// Signal completion state to parent via response.isComplete
	useEffect(() => {
		if (isComplete && !response.isComplete) {
			onResponseChange({
				...response,
				isComplete: true,
			});
		}
	}, [isComplete, response, onResponseChange]);

	// Clear localStorage when exercise completes
	useEffect(() => {
		if (isComplete && summary) {
			try {
				localStorage.removeItem(storageKey);
			} catch {
				// Ignore localStorage errors
			}
		}
	}, [isComplete, summary, storageKey]);

	// Problem statement (from step 0)
	const problemStatement = stepResponses[0]?.text ?? "";

	// Generate AI question when advancing to an analysis step
	useEffect(() => {
		// Only generate for analysis steps (not the first "define problem" step)
		if (isFirstStep || isComplete || !problemStatement) return;

		// Skip if we already have a question for this step
		if (currentAiQuestion) return;

		const generateQuestion = async () => {
			setIsGeneratingQuestion(true);
			setAiError(null);

			try {
				// Build previous steps for context
				const previousSteps = stepResponses.slice(1).map((resp, idx) => ({
					stepNumber: idx + 1,
					question: resp.aiGeneratedPrompt ?? steps[idx + 1]?.prompt ?? "",
					answer: resp.text ?? "",
				}));

				const result = await api<GenerateQuestionResponse>("/ai/causal-analysis/question", {
					method: "POST",
					body: {
						problem: problemStatement,
						previousSteps,
						stepNumber: currentStepIndex,
						maxSteps,
					},
				});

				setCurrentAiQuestion(result.question);
				setLastClassification(result.answerClassification);
				setSuggestsRootCause(result.suggestsRootCause);
			} catch (error) {
				// Check if it's a service unavailable error (circuit breaker open)
				const errorMessage =
					error instanceof Error && error.message.includes("503")
						? "AI service is temporarily unavailable. Using default question."
						: "Failed to generate question. Using default.";
				setAiError(errorMessage);
				// Fall back to the default prompt from the step
				setCurrentAiQuestion(currentStep?.prompt ?? "What caused this to happen?");
			} finally {
				setIsGeneratingQuestion(false);
			}
		};

		generateQuestion();
	}, [
		currentStepIndex,
		isFirstStep,
		isComplete,
		problemStatement,
		currentAiQuestion,
		stepResponses,
		steps,
		currentStep?.prompt,
		maxSteps,
	]);

	// Generate summary when analysis is complete
	useEffect(() => {
		if (!isComplete || summary || isGeneratingSummary) return;
		if (stepResponses.length < 2) return; // Need at least problem + 1 answer

		const generateSummary = async () => {
			setIsGeneratingSummary(true);
			setSummaryError(null);

			try {
				const analysisSteps = stepResponses.slice(1).map((resp, idx) => ({
					stepNumber: idx + 1,
					question: resp.aiGeneratedPrompt ?? steps[idx + 1]?.prompt ?? "",
					answer: resp.text ?? "",
				}));

				const result = await api<GenerateSummaryResponse>("/ai/causal-analysis/summary", {
					method: "POST",
					body: {
						problem: problemStatement,
						steps: analysisSteps,
					},
				});

				setSummary(result);
			} catch (error) {
				// Check if it's a service unavailable error (circuit breaker open)
				const errorMessage =
					error instanceof Error && error.message.includes("503")
						? "AI service is temporarily unavailable. Please try again in 30 seconds."
						: "Failed to generate summary. Please try again.";
				setSummaryError(errorMessage);
			} finally {
				setIsGeneratingSummary(false);
			}
		};

		generateSummary();
	}, [isComplete, summary, isGeneratingSummary, stepResponses, steps, problemStatement]);

	// Check if can submit current step
	const canSubmit = useMemo(() => {
		if (!currentStep && !isFirstStep) return inputText.trim().length > 0;
		if (isGeneratingQuestion) return false;
		// Skip minWords for AI-generated steps - the AI handles brief answers by prompting for more detail
		const isAiGenerated = currentStep?.aiGenerated ?? false;
		if (!isAiGenerated) {
			const minWords = currentStep?.minWords ?? 0;
			const wordCount = inputText.trim().split(/\s+/).filter(Boolean).length;
			if (minWords > 0 && wordCount < minWords) return false;
		}
		return inputText.trim().length > 0;
	}, [currentStep, inputText, isGeneratingQuestion, isFirstStep]);

	// Handle chip click - fills input with expanded sentence
	const handleChipClick = useCallback((chip: string) => {
		const expanded = CHIP_EXPANSIONS[chip] ?? chip;
		setInputText(expanded);
	}, []);

	// Handle step submission
	const handleSubmit = useCallback(async () => {
		if (!canSubmit || disabled) return;

		const newStepResponse: StepResponse = {
			stepNumber: currentStepIndex,
			text: inputText.trim(),
			completedAt: new Date().toISOString(),
			// Store the AI-generated question for analysis steps
			...(currentAiQuestion && !isFirstStep && { aiGeneratedPrompt: currentAiQuestion }),
		};

		const newStepResponses = [...stepResponses, newStepResponse];
		const shouldComplete = suggestsRootCause && newStepResponses.length >= 3;
		const isLastStep = currentStepIndex >= maxSteps - 1;
		const nextIndex = isLastStep || shouldComplete ? currentStepIndex : currentStepIndex + 1;

		onResponseChange({
			...response,
			stepResponses: newStepResponses,
			currentStepIndex: nextIndex,
		});

		// Reset for next step
		setInputText("");
		setCurrentAiQuestion(null);
		setLastClassification(null);
	}, [
		canSubmit,
		disabled,
		currentStepIndex,
		inputText,
		stepResponses,
		maxSteps,
		response,
		onResponseChange,
		currentAiQuestion,
		isFirstStep,
		suggestsRootCause,
	]);

	// Handle Enter key to submit
	const handleKeyDown = useCallback(
		(e: React.KeyboardEvent) => {
			if (e.key === "Enter" && !e.shiftKey && canSubmit) {
				e.preventDefault();
				handleSubmit();
			}
		},
		[canSubmit, handleSubmit]
	);

	// Get the current prompt to display
	const currentPrompt = useMemo(() => {
		if (isFirstStep) return currentStep?.prompt ?? "What problem do you want to analyze?";
		if (currentAiQuestion) return currentAiQuestion;
		if (isGeneratingQuestion) return "Analyzing your response...";
		return currentStep?.prompt ?? "What caused this to happen?";
	}, [isFirstStep, currentStep?.prompt, currentAiQuestion, isGeneratingQuestion]);

	return (
		<div className="space-y-6">
			{/* Completed steps */}
			{stepResponses.length > 0 && (
				<div className="space-y-4">
					{/* Problem statement (step 0) */}
					<div className="rounded-lg border bg-muted/30 p-4">
						<p className="text-sm font-medium text-muted-foreground">Problem</p>
						<p className="mt-1 text-sm">{problemStatement}</p>
					</div>

					{/* Analysis steps */}
					{stepResponses.slice(1).map((stepResp, idx) => {
						const stepNum = idx + 1;
						const step = steps[idx + 1];
						return (
							<div key={stepResp.stepNumber} className="rounded-lg border bg-muted/30 p-4">
								<div className="flex items-center gap-2">
									<p className="text-sm font-medium text-muted-foreground">Step {stepNum}</p>
									<ChevronRight className="h-3 w-3 text-muted-foreground" />
								</div>
								{stepResp.aiGeneratedPrompt && (
									<p className="mt-1 text-xs text-muted-foreground italic">
										{stepResp.aiGeneratedPrompt}
									</p>
								)}
								{!stepResp.aiGeneratedPrompt && step?.prompt && (
									<p className="mt-1 text-xs text-muted-foreground italic">{step.prompt}</p>
								)}
								<p className="mt-2 text-sm">{stepResp.text}</p>
							</div>
						);
					})}
				</div>
			)}

			{/* Current step input */}
			{!isComplete && (
				<div className="space-y-4">
					{/* Prompt */}
					<div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
						<div className="flex items-center justify-between">
							<p className="text-sm font-medium">
								{isFirstStep ? "Define your problem" : `Step ${currentStepIndex}`}
							</p>
							{lastClassification && !isFirstStep && (
								<span className="text-xs text-muted-foreground">
									{CLASSIFICATION_LABELS[lastClassification]}
								</span>
							)}
						</div>
						{isGeneratingQuestion ? (
							<div className="mt-2 space-y-2">
								<Skeleton className="h-4 w-full" />
								<Skeleton className="h-4 w-3/4" />
							</div>
						) : (
							<p className="mt-1 text-sm text-muted-foreground">{currentPrompt}</p>
						)}
						{suggestsRootCause && stepResponses.length >= 3 && (
							<div className="mt-3 flex items-center gap-2 text-xs text-green-600 dark:text-green-400">
								<CheckCircle2 className="h-3.5 w-3.5" />
								<span>Analysis suggests you may have found the root cause</span>
							</div>
						)}
					</div>

					{/* Error message */}
					{aiError && <p className="text-xs text-destructive">{aiError}</p>}

					{/* Chips for first step */}
					{isFirstStep && currentStep?.inputType === "chips" && currentStep.chips && (
						<div className="flex flex-wrap gap-2">
							{currentStep.chips.map((chip) => (
								<Button
									key={chip}
									variant="outline"
									size="sm"
									onClick={() => handleChipClick(chip)}
									disabled={disabled}
									className="h-auto py-1.5 px-3 text-xs"
								>
									{chip}
								</Button>
							))}
						</div>
					)}

					{/* Input */}
					<div className="flex gap-2">
						{isFirstStep ? (
							<Textarea
								value={inputText}
								onChange={(e) => setInputText(e.target.value)}
								onKeyDown={handleKeyDown}
								disabled={disabled}
								placeholder="Describe your problem..."
								className={cn(
									"min-h-[80px] resize-y text-sm",
									disabled && "cursor-not-allowed opacity-60"
								)}
							/>
						) : (
							<Input
								value={inputText}
								onChange={(e) => setInputText(e.target.value)}
								onKeyDown={handleKeyDown}
								disabled={disabled || isGeneratingQuestion}
								placeholder="Enter your answer..."
								className={cn(
									"flex-1",
									(disabled || isGeneratingQuestion) && "cursor-not-allowed opacity-60"
								)}
							/>
						)}
						<Button
							onClick={handleSubmit}
							disabled={!canSubmit || disabled}
							size={isFirstStep ? "default" : "icon"}
							className={cn(!isFirstStep && "shrink-0")}
						>
							{isFirstStep ? "Continue" : <Send className="h-4 w-4" />}
						</Button>
					</div>
				</div>
			)}

			{/* Completion state */}
			{isComplete && (
				<div className="space-y-4">
					{/* Loading state for summary */}
					{isGeneratingSummary && (
						<div className="space-y-4">
							{/* Acknowledgment skeleton */}
							<div className="rounded-lg border border-purple-200 bg-purple-50 p-4 dark:border-purple-800 dark:bg-purple-950/30">
								<Skeleton className="h-4 w-32" />
								<Skeleton className="mt-2 h-4 w-full" />
								<Skeleton className="mt-1 h-4 w-3/4" />
							</div>
							{/* Root cause skeleton */}
							<div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
								<Skeleton className="h-3 w-24" />
								<Skeleton className="mt-2 h-5 w-full" />
								<Skeleton className="mt-2 h-5 w-16" />
							</div>
							{/* Additional sections skeleton */}
							<div className="rounded-lg border bg-muted/30 p-4">
								<Skeleton className="h-3 w-20" />
								<Skeleton className="mt-2 h-4 w-full" />
								<Skeleton className="mt-1 h-4 w-5/6" />
							</div>
							<div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/30">
								<Skeleton className="h-3 w-36" />
								<Skeleton className="mt-2 h-4 w-full" />
								<Skeleton className="mt-1 h-4 w-2/3" />
							</div>
						</div>
					)}

					{/* Error state */}
					{summaryError && (
						<div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4">
							<p className="text-sm text-destructive">{summaryError}</p>
						</div>
					)}

					{/* Summary display */}
					{summary && (
						<div className="space-y-4">
							{/* Acknowledgment - Personal recognition first */}
							<div className="rounded-lg border border-purple-200 bg-purple-50 p-4 dark:border-purple-800 dark:bg-purple-950/30">
								<div className="flex items-center gap-2">
									<Sparkles className="h-4 w-4 text-purple-600 dark:text-purple-400" />
									<p className="text-xs font-medium uppercase tracking-wide text-purple-700 dark:text-purple-300">
										What You Did Well
									</p>
								</div>
								<p className="mt-2 text-sm text-purple-900 dark:text-purple-100">
									{summary.acknowledgment}
								</p>
							</div>

							{/* User Quotes - Mirror their language */}
							{(summary.userQuotes?.length ?? 0) > 0 && (
								<div className="rounded-lg border bg-muted/30 p-4">
									<div className="flex items-center gap-2">
										<Quote className="h-4 w-4 text-muted-foreground" />
										<p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
											Your Words That Stood Out
										</p>
									</div>
									<div className="mt-3 flex flex-wrap gap-2">
										{summary.userQuotes.map((quote) => (
											<span
												key={`${quote.stepNumber}-${quote.text.slice(0, 20)}`}
												className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs"
											>
												<span className="italic">"{quote.text}"</span>
												<span className="text-muted-foreground">— Step {quote.stepNumber}</span>
											</span>
										))}
									</div>
								</div>
							)}

							{/* Root Cause */}
							<div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
								<p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
									Root Cause Identified
								</p>
								<p className="mt-2 text-sm font-medium">{summary.rootCause}</p>
								<div className="mt-2 flex items-center gap-2">
									<span
										className={cn(
											"rounded-full px-2 py-0.5 text-xs font-medium",
											summary.confidenceLevel === "high" &&
												"bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
											summary.confidenceLevel === "medium" &&
												"bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
											summary.confidenceLevel === "low" &&
												"bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
										)}
									>
										{summary.confidenceLevel} confidence
									</span>
								</div>
							</div>

							{/* Observed Patterns - What we noticed about their thinking */}
							{(summary.observedPatterns?.length ?? 0) > 0 && (
								<div className="rounded-lg border bg-muted/30 p-4">
									<p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
										Patterns We Noticed
									</p>
									<ul className="mt-2 space-y-1">
										{summary.observedPatterns.map((pattern) => (
											<li key={pattern.slice(0, 50)} className="flex items-start gap-2 text-sm">
												<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />
												{pattern}
											</li>
										))}
									</ul>
								</div>
							)}

							{/* Insight */}
							<div className="rounded-lg border bg-muted/30 p-4">
								<p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
									Key Insight
								</p>
								<p className="mt-2 text-sm">{summary.insight}</p>
							</div>

							{/* Countermeasure */}
							<div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/30">
								<p className="text-xs font-medium uppercase tracking-wide text-green-700 dark:text-green-300">
									Recommended Countermeasure
								</p>
								<p className="mt-2 text-sm text-green-900 dark:text-green-100">
									{summary.countermeasure}
								</p>
							</div>

							{/* Micro-Action - Concrete next step */}
							<div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
								<div className="flex items-center gap-2">
									<Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
									<p className="text-xs font-medium uppercase tracking-wide text-blue-700 dark:text-blue-300">
										Your Next Step (Today)
									</p>
								</div>
								<p className="mt-2 text-sm text-blue-900 dark:text-blue-100">
									{summary.microAction}
								</p>
							</div>

							{/* Verification Question */}
							<div className="rounded-lg border bg-muted/30 p-4">
								<p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
									Verification Question
								</p>
								<p className="mt-2 text-sm italic text-muted-foreground">
									"{summary.verificationQuestion}"
								</p>
							</div>

							{/* Completion indicator */}
							<div className="flex items-center gap-2 text-sm text-muted-foreground">
								<CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
								<span>
									Analysis complete — explored {stepResponses.length - 1} levels of causation
								</span>
							</div>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
