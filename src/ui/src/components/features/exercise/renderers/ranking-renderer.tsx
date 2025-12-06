import { ArrowDown, ArrowUp, Check, GripVertical, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RankingItem } from "../exercise.types";
import type { ExerciseRendererProps } from "./renderers.types";

/**
 * Ranking exercise renderer.
 * Allows users to order items by dragging or using arrow buttons.
 */
export function RankingRenderer({
	exercise,
	response,
	onResponseChange,
	disabled = false,
	showFeedback = false,
}: ExerciseRendererProps) {
	const { content } = exercise;
	const items = content.items ?? [];
	const [draggingId, setDraggingId] = useState<string | null>(null);

	// Get ordered items based on response or initial order
	const orderedIds = response.orderedItemIds ?? items.map((item) => item.id);
	const orderedItems = useMemo(() => {
		return orderedIds
			.map((id) => items.find((item) => item.id === id))
			.filter((item): item is RankingItem => item !== undefined);
	}, [orderedIds, items]);

	const handleMoveUp = useCallback(
		(index: number) => {
			if (index === 0 || disabled) return;
			const newOrder = [...orderedIds];
			const current = newOrder[index];
			const previous = newOrder[index - 1];
			if (current !== undefined && previous !== undefined) {
				newOrder[index - 1] = current;
				newOrder[index] = previous;
				onResponseChange({ ...response, orderedItemIds: newOrder });
			}
		},
		[orderedIds, onResponseChange, response, disabled]
	);

	const handleMoveDown = useCallback(
		(index: number) => {
			if (index === orderedIds.length - 1 || disabled) return;
			const newOrder = [...orderedIds];
			const current = newOrder[index];
			const next = newOrder[index + 1];
			if (current !== undefined && next !== undefined) {
				newOrder[index] = next;
				newOrder[index + 1] = current;
				onResponseChange({ ...response, orderedItemIds: newOrder });
			}
		},
		[orderedIds, onResponseChange, response, disabled]
	);

	const handleDragStart = (e: React.DragEvent, id: string) => {
		if (disabled) return;
		setDraggingId(id);
		e.dataTransfer.effectAllowed = "move";
		e.dataTransfer.setData("text/plain", id);
	};

	const handleDragEnd = () => {
		setDraggingId(null);
	};

	const handleDragOver = (e: React.DragEvent) => {
		e.preventDefault();
		e.dataTransfer.dropEffect = "move";
	};

	const handleDrop = (e: React.DragEvent, targetIndex: number) => {
		e.preventDefault();
		if (disabled) return;

		const draggedId = e.dataTransfer.getData("text/plain");
		const draggedIndex = orderedIds.indexOf(draggedId);

		if (draggedIndex === -1 || draggedIndex === targetIndex) {
			setDraggingId(null);
			return;
		}

		const newOrder = [...orderedIds];
		newOrder.splice(draggedIndex, 1);
		newOrder.splice(targetIndex, 0, draggedId);

		onResponseChange({ ...response, orderedItemIds: newOrder });
		setDraggingId(null);
	};

	// Check if item is in correct position (for feedback)
	const isCorrectPosition = (item: RankingItem, index: number) => {
		if (!showFeedback || item.correctOrder === undefined) return null;
		return item.correctOrder === index + 1;
	};

	return (
		<div className="space-y-4">
			{/* Prompt */}
			{content.prompt && <p className="text-lg font-medium leading-relaxed">{content.prompt}</p>}

			{/* Instructions */}
			<p className="text-sm text-muted-foreground">
				Drag items or use the arrows to arrange them in the correct order.
			</p>

			{/* Ranking list */}
			<div className="space-y-2" role="listbox" aria-label="Items to rank">
				{orderedItems.map((item, index) => {
					const isDragging = draggingId === item.id;
					const isCorrect = isCorrectPosition(item, index);

					return (
						<button
							type="button"
							key={item.id}
							draggable={!disabled}
							onDragStart={(e) => handleDragStart(e, item.id)}
							onDragEnd={handleDragEnd}
							onDragOver={handleDragOver}
							onDrop={(e) => handleDrop(e, index)}
							role="option"
							aria-selected={isDragging}
							tabIndex={disabled ? -1 : 0}
							className={cn(
								"flex items-center gap-3 rounded-lg border bg-background p-4 transition-all",
								!disabled && "cursor-grab hover:border-primary/50 hover:bg-muted/30",
								isDragging && "cursor-grabbing opacity-50 ring-2 ring-primary",
								disabled && "cursor-not-allowed opacity-60",
								// Feedback states
								showFeedback &&
									isCorrect === true &&
									"border-green-500 bg-green-50 dark:bg-green-950/30",
								showFeedback && isCorrect === false && "border-red-500 bg-red-50 dark:bg-red-950/30"
							)}
						>
							{/* Drag handle */}
							<span
								className={cn("flex-shrink-0 text-muted-foreground", !disabled && "cursor-grab")}
								aria-hidden="true"
							>
								<GripVertical className="h-5 w-5" />
							</span>

							{/* Position number */}
							<span
								className={cn(
									"flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-sm font-medium",
									"bg-muted text-muted-foreground",
									showFeedback && isCorrect === true && "bg-green-500 text-white",
									showFeedback && isCorrect === false && "bg-red-500 text-white"
								)}
							>
								{index + 1}
							</span>

							{/* Item text */}
							<span className="flex-1">{item.text}</span>

							{/* Arrow controls */}
							{!disabled && (
								<div className="flex flex-shrink-0 gap-1">
									<Button
										type="button"
										variant="ghost"
										size="icon"
										className="h-8 w-8"
										onClick={() => handleMoveUp(index)}
										disabled={index === 0}
										aria-label={`Move ${item.text} up`}
									>
										<ArrowUp className="h-4 w-4" />
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										className="h-8 w-8"
										onClick={() => handleMoveDown(index)}
										disabled={index === orderedItems.length - 1}
										aria-label={`Move ${item.text} down`}
									>
										<ArrowDown className="h-4 w-4" />
									</Button>
								</div>
							)}

							{/* Feedback indicator */}
							{showFeedback && isCorrect !== null && (
								<span className="flex-shrink-0">
									{isCorrect ? (
										<Check className="h-5 w-5 text-green-600 dark:text-green-400" />
									) : (
										<X className="h-5 w-5 text-red-600 dark:text-red-400" />
									)}
								</span>
							)}
						</button>
					);
				})}
			</div>

			{/* Correct order (shown after feedback) */}
			{showFeedback && (
				<div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
					<p className="text-sm font-medium text-blue-900 dark:text-blue-100">Correct Order</p>
					<ol className="mt-2 list-decimal list-inside space-y-1 text-sm text-blue-800 dark:text-blue-200">
						{[...items]
							.sort((a, b) => (a.correctOrder ?? 0) - (b.correctOrder ?? 0))
							.map((item) => (
								<li key={item.id}>{item.text}</li>
							))}
					</ol>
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
