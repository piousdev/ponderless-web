import type {
	ExerciseRendererProps,
	ExerciseRendererRegistry,
	ExerciseType,
} from "../exercise.types";
import { CausalAnalysisRenderer } from "./causal-analysis-renderer";
import { MatchingRenderer } from "./matching-renderer";
import { MultipleChoiceRenderer } from "./multiple-choice-renderer";
import { OpenEndedRenderer } from "./open-ended-renderer";
import { RankingRenderer } from "./ranking-renderer";
import { ReflectionRenderer } from "./reflection-renderer";
import { ScenarioRenderer } from "./scenario-renderer";
import { TimedDecisionRenderer } from "./timed-decision-renderer";

/**
 * Registry mapping exercise types to their renderer components
 */
const rendererRegistry: ExerciseRendererRegistry = {
	multiple_choice: MultipleChoiceRenderer,
	open_ended: OpenEndedRenderer,
	scenario: ScenarioRenderer,
	ranking: RankingRenderer,
	matching: MatchingRenderer,
	reflection: ReflectionRenderer,
	timed_decision: TimedDecisionRenderer,
	guided_analysis: CausalAnalysisRenderer,
	causal_analysis: CausalAnalysisRenderer,
};

/**
 * Get the appropriate renderer component for an exercise type
 */
export function getExerciseRenderer(
	type: ExerciseType
): React.ComponentType<ExerciseRendererProps> {
	return rendererRegistry[type];
}

/**
 * Main exercise renderer component.
 * Automatically selects the correct renderer based on exercise type.
 */
export function ExerciseRenderer(props: ExerciseRendererProps) {
	const { exercise } = props;
	const Renderer = getExerciseRenderer(exercise.exerciseType);

	if (!Renderer) {
		return (
			<div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950/30">
				<p className="text-sm text-red-800 dark:text-red-200">
					Unknown exercise type: {exercise.exerciseType}
				</p>
			</div>
		);
	}

	return <Renderer {...props} />;
}

export { rendererRegistry };
