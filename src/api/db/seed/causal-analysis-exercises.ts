import { eq } from "drizzle-orm";
import { db } from "../index";
import { exercise } from "../schema/exercise";
import { module } from "../schema/module";

type InsertExercise = typeof exercise.$inferInsert;

/**
 * Causal Analysis exercise - adaptive root cause analysis.
 *
 * The user defines their own problem and works through adaptive questions
 * to identify the root cause. Unlike the rigid "5 Whys", this approach:
 * - Adapts questions based on answer quality and type
 * - Doesn't stop at human error - digs for systemic causes
 * - Can complete early if root cause is found
 * - Provides countermeasures, not just solutions
 */
const causalAnalysisExercise: Omit<InsertExercise, "moduleId"> = {
	title: "Root Cause Analysis",
	slug: "causal-analysis",
	description: "Identify the root cause of any problem through adaptive questioning.",
	instructions:
		"Start by defining a problem you want to analyze. Then answer questions that adapt to your responses, digging deeper until you find the systemic root cause.",
	instructionsShort: "Find root causes through adaptive questioning",
	exerciseType: "causal_analysis",
	content: {
		steps: [
			{
				stepNumber: 0,
				title: "Define Your Problem",
				prompt: "What problem do you want to analyze?",
				inputType: "chips" as const,
				chips: [
					"I jump to conclusions",
					"I struggle with decisions",
					"I fall for confirmation bias",
					"My arguments lack structure",
				],
				minWords: 3,
				aiGenerated: false,
			},
			{
				stepNumber: 1,
				title: "Step 1",
				prompt: "What caused this to happen?",
				inputType: "open_ended" as const,
				aiGenerated: true,
			},
			{
				stepNumber: 2,
				title: "Step 2",
				prompt: "What led to that?",
				inputType: "open_ended" as const,
				aiGenerated: true,
			},
			{
				stepNumber: 3,
				title: "Step 3",
				prompt: "What allowed that to occur?",
				inputType: "open_ended" as const,
				aiGenerated: true,
			},
			{
				stepNumber: 4,
				title: "Step 4",
				prompt: "What systemic factor enabled this?",
				inputType: "open_ended" as const,
				aiGenerated: true,
			},
			{
				stepNumber: 5,
				title: "Step 5",
				prompt: "What is the underlying cause?",
				inputType: "open_ended" as const,
				aiGenerated: true,
			},
			{
				stepNumber: 6,
				title: "Step 6",
				prompt: "What root cause does this reveal?",
				inputType: "open_ended" as const,
				aiGenerated: true,
			},
			{
				stepNumber: 7,
				title: "Step 7 (Final)",
				prompt: "What is the fundamental root cause?",
				inputType: "open_ended" as const,
				aiGenerated: true,
			},
		],
		explanation:
			"Root cause analysis helps you move beyond symptoms to find systemic issues. By asking adaptive questions, you peel back layers until you reach a fundamental cause that, if addressed with a countermeasure, would prevent the problem from recurring. Unlike simple 'Why?' questioning, this approach adapts to your answers, doesn't stop at human error, and focuses on processes and systems.",
	},
	level: 1,
	difficultyScore: 40,
	difficulty: "easy",
	estimatedDurationSeconds: 420, // 7 minutes for potentially more steps
	points: 20, // More points for more thorough analysis
	scoringType: "ai_evaluated",
	aiEvaluationEnabled: true,
	aiEvaluationPrompt:
		"Evaluate the user's causal analysis. Check if: (1) Each answer logically follows from the previous question, (2) The analysis doesn't stop at human error but identifies systemic causes, (3) The final answer identifies a root cause that could be addressed with a preventive countermeasure rather than just treating symptoms.",
	tags: ["root-cause-analysis", "problem-solving", "systems-thinking"],
	biasTypes: [],
	hasExtendedMode: false,
	isIntegrationExercise: false,
	active: true,
};

/**
 * Seeds the Causal Analysis exercise.
 */
export async function seedCausalAnalysisExercises(): Promise<void> {
	console.log("Seeding Causal Analysis exercise...");

	const hypothesisModule = await db
		.select()
		.from(module)
		.where(eq(module.slug, "hypothesis-generation"))
		.limit(1);

	const foundModule = hypothesisModule[0];
	if (!foundModule) {
		console.warn("Hypothesis Generation module not found. Run seedModules first.");
		return;
	}

	const moduleId = foundModule.id;

	await db
		.insert(exercise)
		.values({ ...causalAnalysisExercise, moduleId })
		.onConflictDoUpdate({
			target: [exercise.moduleId, exercise.slug],
			set: {
				title: causalAnalysisExercise.title,
				description: causalAnalysisExercise.description,
				instructions: causalAnalysisExercise.instructions,
				instructionsShort: causalAnalysisExercise.instructionsShort,
				exerciseType: causalAnalysisExercise.exerciseType,
				content: causalAnalysisExercise.content,
				level: causalAnalysisExercise.level,
				difficultyScore: causalAnalysisExercise.difficultyScore,
				difficulty: causalAnalysisExercise.difficulty,
				estimatedDurationSeconds: causalAnalysisExercise.estimatedDurationSeconds,
				points: causalAnalysisExercise.points,
				scoringType: causalAnalysisExercise.scoringType,
				aiEvaluationEnabled: causalAnalysisExercise.aiEvaluationEnabled,
				aiEvaluationPrompt: causalAnalysisExercise.aiEvaluationPrompt,
				tags: causalAnalysisExercise.tags,
				active: causalAnalysisExercise.active,
				updatedAt: new Date(),
			},
		});

	console.log("Seeded Causal Analysis exercise");
}
