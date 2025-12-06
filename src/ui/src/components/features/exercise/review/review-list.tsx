import { useState } from "react";
import { cn } from "@/lib/utils";
import { ExerciseReviewItem } from "./exercise-review-item";
import type { ReviewListProps } from "./review.types";

/**
 * Review list component.
 * Shows all exercises in a session with expandable details.
 */
export function ReviewList({ exercises, className }: ReviewListProps) {
	const [expandedId, setExpandedId] = useState<string | null>(null);

	const handleToggle = (exerciseId: string) => {
		setExpandedId((prev) => (prev === exerciseId ? null : exerciseId));
	};

	if (exercises.length === 0) {
		return (
			<div className={cn("text-center text-muted-foreground py-8", className)}>
				No exercises to review.
			</div>
		);
	}

	return (
		<div className={cn("space-y-3", className)}>
			{exercises.map((exercise, index) => (
				<ExerciseReviewItem
					key={exercise.id}
					exercise={exercise}
					index={index + 1}
					isExpanded={expandedId === exercise.id}
					onToggle={() => handleToggle(exercise.id)}
				/>
			))}
		</div>
	);
}
