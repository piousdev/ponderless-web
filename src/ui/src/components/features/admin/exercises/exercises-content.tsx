/**
 * ExercisesContent - Main exercises admin page content
 */

import { Plus } from "lucide-react";
import { useState } from "react";
import { AdminPageHeader } from "@/components/features/admin";
import { Button } from "@/components/ui/button";
import { QueryProvider } from "@/lib/query";
import { ExerciseStatsDialog, ExercisesList } from "./components";
import type { Exercise, ExercisesContentProps } from "./exercises.types";

/**
 * Inner content component with hooks
 */
function ExercisesContentInner({ user: _user }: ExercisesContentProps) {
	const [statsExerciseId, setStatsExerciseId] = useState<string | null>(null);

	const handleEditExercise = (exercise: Exercise) => {
		// For now, navigate to detail page
		// TODO: Open edit dialog when implemented
		window.location.href = `/admin/exercises/${exercise.id}`;
	};

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Exercise Management"
				description="Create, edit, and manage exercises across all modules"
				breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Exercises" }]}
				actions={
					<Button>
						<Plus className="mr-2 h-4 w-4" />
						Create Exercise
					</Button>
				}
				testId="exercises-header"
			/>

			<ExercisesList onEditExercise={handleEditExercise} />

			<ExerciseStatsDialog
				exerciseId={statsExerciseId}
				open={!!statsExerciseId}
				onOpenChange={(open) => !open && setStatsExerciseId(null)}
			/>
		</div>
	);
}

/**
 * ExercisesContent component - Wraps content in QueryProvider
 */
export function ExercisesContent(props: ExercisesContentProps) {
	return (
		<QueryProvider>
			<ExercisesContentInner {...props} />
		</QueryProvider>
	);
}
