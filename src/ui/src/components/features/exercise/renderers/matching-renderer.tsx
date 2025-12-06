import { Link2, Link2Off } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ExerciseRendererProps } from "./renderers.types";

/**
 * Matching exercise renderer.
 * Allows users to connect pairs of items.
 */
export function MatchingRenderer({
	exercise,
	response,
	onResponseChange,
	disabled = false,
	showFeedback = false,
}: ExerciseRendererProps) {
	const { content } = exercise;
	const pairs = content.pairs ?? [];
	const [selectedLeft, setSelectedLeft] = useState<string | null>(null);

	// Get matches from response
	const matches = response.matches ?? [];

	// Create lookup maps
	const leftItems = useMemo(
		() => pairs.map((pair, index) => ({ id: `left-${index}`, text: pair.left })),
		[pairs]
	);

	const rightItems = useMemo(() => {
		// Shuffle right items for the exercise (but keep consistent for same exercise)
		const items = pairs.map((pair, index) => ({ id: `right-${index}`, text: pair.right }));
		// Simple deterministic shuffle based on exercise id
		return items.sort((a, b) => {
			const hashA = (exercise.id.charCodeAt(0) || 0) + a.id.charCodeAt(a.id.length - 1);
			const hashB = (exercise.id.charCodeAt(0) || 0) + b.id.charCodeAt(b.id.length - 1);
			return hashA - hashB;
		});
	}, [pairs, exercise.id]);

	// Check if items are matched
	const getMatchForLeft = (leftId: string) => matches.find((m) => m.leftId === leftId)?.rightId;

	const getMatchForRight = (rightId: string) => matches.find((m) => m.rightId === rightId)?.leftId;

	// Check if match is correct
	const isMatchCorrect = (leftId: string, rightId: string) => {
		if (!showFeedback) return null;
		const leftIndex = Number.parseInt(leftId.split("-")[1] ?? "0", 10);
		const rightIndex = Number.parseInt(rightId.split("-")[1] ?? "0", 10);
		return leftIndex === rightIndex;
	};

	const handleLeftClick = useCallback(
		(leftId: string) => {
			if (disabled) return;

			const existingMatch = matches.find((m) => m.leftId === leftId)?.rightId;
			if (existingMatch) {
				// Remove existing match
				const newMatches = matches.filter((m) => m.leftId !== leftId);
				onResponseChange({ ...response, matches: newMatches });
				setSelectedLeft(null);
			} else {
				setSelectedLeft(leftId);
			}
		},
		[disabled, matches, onResponseChange, response]
	);

	const handleRightClick = useCallback(
		(rightId: string) => {
			if (disabled || !selectedLeft) return;

			// Check if right is already matched
			const existingMatchForRight = matches.find((m) => m.rightId === rightId)?.leftId;
			let newMatches = [...matches];

			// Remove existing match for this right item
			if (existingMatchForRight) {
				newMatches = newMatches.filter((m) => m.rightId !== rightId);
			}

			// Remove existing match for this left item
			newMatches = newMatches.filter((m) => m.leftId !== selectedLeft);

			// Add new match
			newMatches.push({ leftId: selectedLeft, rightId });

			onResponseChange({ ...response, matches: newMatches });
			setSelectedLeft(null);
		},
		[disabled, selectedLeft, matches, onResponseChange, response]
	);

	const handleClearAll = useCallback(() => {
		if (disabled) return;
		onResponseChange({ ...response, matches: [] });
		setSelectedLeft(null);
	}, [disabled, onResponseChange, response]);

	return (
		<div className="space-y-4">
			{/* Prompt */}
			{content.prompt && <p className="text-lg font-medium leading-relaxed">{content.prompt}</p>}

			{/* Instructions */}
			<div className="flex items-center justify-between">
				<p className="text-sm text-muted-foreground">
					Click an item on the left, then click its match on the right.
				</p>
				{matches.length > 0 && !disabled && (
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={handleClearAll}
						className="text-muted-foreground"
					>
						<Link2Off className="mr-1 h-4 w-4" />
						Clear all
					</Button>
				)}
			</div>

			{/* Matching grid */}
			<div className="grid grid-cols-2 gap-4">
				{/* Left column */}
				<div className="space-y-2" role="listbox" aria-label="Items to match">
					{leftItems.map((item) => {
						const matchedRight = getMatchForLeft(item.id);
						const isSelected = selectedLeft === item.id;
						const isMatched = !!matchedRight;
						const matchCorrect = matchedRight ? isMatchCorrect(item.id, matchedRight) : null;

						return (
							<button
								key={item.id}
								type="button"
								onClick={() => handleLeftClick(item.id)}
								disabled={disabled}
								aria-pressed={isSelected}
								className={cn(
									"flex w-full items-center gap-2 rounded-lg border p-3 text-left transition-all",
									"hover:border-primary/50 hover:bg-muted/30",
									"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
									isSelected && "border-primary bg-primary/10 ring-2 ring-primary",
									isMatched && !showFeedback && "border-green-500 bg-green-50 dark:bg-green-950/30",
									disabled && "cursor-not-allowed opacity-60",
									// Feedback states
									showFeedback &&
										matchCorrect === true &&
										"border-green-500 bg-green-50 dark:bg-green-950/30",
									showFeedback &&
										matchCorrect === false &&
										"border-red-500 bg-red-50 dark:bg-red-950/30"
								)}
							>
								<span className="flex-1 text-sm">{item.text}</span>
								{isMatched && (
									<Link2
										className={cn(
											"h-4 w-4 flex-shrink-0",
											showFeedback && matchCorrect === true && "text-green-600",
											showFeedback && matchCorrect === false && "text-red-600",
											!showFeedback && "text-green-600"
										)}
									/>
								)}
							</button>
						);
					})}
				</div>

				{/* Right column */}
				<div className="space-y-2" role="listbox" aria-label="Matching items">
					{rightItems.map((item) => {
						const matchedLeft = getMatchForRight(item.id);
						const isMatched = !!matchedLeft;
						const matchCorrect = matchedLeft ? isMatchCorrect(matchedLeft, item.id) : null;

						return (
							<button
								key={item.id}
								type="button"
								onClick={() => handleRightClick(item.id)}
								disabled={disabled || !selectedLeft}
								className={cn(
									"flex w-full items-center gap-2 rounded-lg border p-3 text-left transition-all",
									selectedLeft && "hover:border-primary/50 hover:bg-muted/30",
									"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
									isMatched && !showFeedback && "border-green-500 bg-green-50 dark:bg-green-950/30",
									(disabled || !selectedLeft) && "cursor-not-allowed opacity-60",
									// Feedback states
									showFeedback &&
										matchCorrect === true &&
										"border-green-500 bg-green-50 dark:bg-green-950/30",
									showFeedback &&
										matchCorrect === false &&
										"border-red-500 bg-red-50 dark:bg-red-950/30"
								)}
							>
								{isMatched && (
									<Link2
										className={cn(
											"h-4 w-4 flex-shrink-0",
											showFeedback && matchCorrect === true && "text-green-600",
											showFeedback && matchCorrect === false && "text-red-600",
											!showFeedback && "text-green-600"
										)}
									/>
								)}
								<span className="flex-1 text-sm">{item.text}</span>
							</button>
						);
					})}
				</div>
			</div>

			{/* Progress */}
			<p className="text-sm text-muted-foreground">
				{matches.length} of {pairs.length} matched
			</p>

			{/* Correct matches (shown after feedback) */}
			{showFeedback && (
				<div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
					<p className="text-sm font-medium text-blue-900 dark:text-blue-100">Correct Matches</p>
					<ul className="mt-2 space-y-1 text-sm text-blue-800 dark:text-blue-200">
						{pairs.map((pair) => (
							<li key={`${pair.left}-${pair.right}`} className="flex items-center gap-2">
								<span>{pair.left}</span>
								<span className="text-blue-500">→</span>
								<span>{pair.right}</span>
							</li>
						))}
					</ul>
				</div>
			)}

			{/* Explanation (if provided) */}
			{showFeedback && content.explanation && (
				<div className="rounded-lg border border-muted bg-muted/30 p-4">
					<p className="text-sm font-medium">Explanation</p>
					<p className="mt-1 text-sm text-muted-foreground">{content.explanation}</p>
				</div>
			)}
		</div>
	);
}
