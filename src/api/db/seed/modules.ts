import { db } from "../index";
import { module } from "../schema/module";

type InsertModule = typeof module.$inferInsert;

/**
 * The 6 core skill modules based on the cognitive training taxonomy.
 *
 * Pipeline Phases:
 * - generation: Creating ideas and possibilities
 * - analysis: Evaluating and critiquing
 * - execution: Making and implementing decisions
 *
 * Cross-module effects define how excellence in one module
 * boosts related modules (strong = +5, moderate = +3).
 */
const skillModules: InsertModule[] = [
	{
		name: "Hypothesis Generation",
		slug: "hypothesis-generation",
		description:
			"Learn to generate multiple plausible explanations for observations and phenomena. This foundational skill trains you to avoid anchoring on the first explanation that comes to mind and instead explore a diverse range of possibilities before committing to any single interpretation.",
		shortDescription: "Generate multiple plausible explanations",
		icon: "lightbulb",
		color: "#F59E0B",
		pipelinePhase: "generation",
		learningObjectives: [
			"Generate multiple hypotheses for any given observation",
			"Avoid premature closure on first explanations",
			"Identify key assumptions underlying each hypothesis",
			"Rank hypotheses by testability and prior probability",
			"Recognize when additional hypotheses should be considered",
		],
		relatedModules: [
			{ moduleSlug: "scenario-speculation", boostType: "strong", boostAmount: 5 },
			{ moduleSlug: "bias-recognition", boostType: "moderate", boostAmount: 3 },
		],
		estimatedDurationMinutes: 2,
		totalExercises: 0,
		displayOrder: 1,
		active: true,
		requiresSubscription: false,
	},
	{
		name: "Scenario Speculation",
		slug: "scenario-speculation",
		description:
			"Develop the ability to imagine and analyze multiple future scenarios. This skill helps you think through potential outcomes, consider second-order effects, and prepare for various possibilities rather than being blindsided by unexpected developments.",
		shortDescription: "Imagine and analyze future scenarios",
		icon: "route",
		color: "#8B5CF6",
		pipelinePhase: "generation",
		learningObjectives: [
			"Construct coherent future scenarios from current information",
			"Identify key drivers that differentiate scenarios",
			"Consider second and third-order effects",
			"Assign rough probabilities to different outcomes",
			"Recognize scenario blind spots and update accordingly",
		],
		relatedModules: [
			{ moduleSlug: "hypothesis-generation", boostType: "strong", boostAmount: 5 },
			{ moduleSlug: "decision-frameworks", boostType: "moderate", boostAmount: 3 },
		],
		estimatedDurationMinutes: 2,
		totalExercises: 0,
		displayOrder: 2,
		active: true,
		requiresSubscription: false,
	},
	{
		name: "Bias Recognition",
		slug: "bias-recognition",
		description:
			"Master the identification of cognitive biases in yourself and others. Learn to spot confirmation bias, anchoring, availability heuristic, and dozens of other mental shortcuts that can lead to flawed reasoning and poor decisions.",
		shortDescription: "Identify cognitive biases in reasoning",
		icon: "eye",
		color: "#EF4444",
		pipelinePhase: "analysis",
		learningObjectives: [
			"Identify common cognitive biases in real-world scenarios",
			"Recognize bias triggers in your own thinking",
			"Distinguish between biases that look similar",
			"Understand when heuristics help vs. hurt",
			"Apply debiasing techniques effectively",
		],
		relatedModules: [
			{ moduleSlug: "argument-evaluation", boostType: "strong", boostAmount: 5 },
			{ moduleSlug: "hypothesis-generation", boostType: "moderate", boostAmount: 3 },
			{ moduleSlug: "execution-under-uncertainty", boostType: "moderate", boostAmount: 3 },
		],
		estimatedDurationMinutes: 2,
		totalExercises: 0,
		displayOrder: 3,
		active: true,
		requiresSubscription: false,
	},
	{
		name: "Argument Evaluation",
		slug: "argument-evaluation",
		description:
			"Sharpen your ability to analyze and critique arguments. Learn to identify logical fallacies, evaluate evidence quality, distinguish correlation from causation, and assess the strength of reasoning chains in complex arguments.",
		shortDescription: "Analyze and critique arguments",
		icon: "scale",
		color: "#3B82F6",
		pipelinePhase: "analysis",
		learningObjectives: [
			"Identify logical fallacies in arguments",
			"Evaluate the quality and relevance of evidence",
			"Distinguish correlation from causation",
			"Assess argument structure and validity",
			"Construct and defend counterarguments",
		],
		relatedModules: [
			{ moduleSlug: "bias-recognition", boostType: "strong", boostAmount: 5 },
			{ moduleSlug: "decision-frameworks", boostType: "moderate", boostAmount: 3 },
		],
		estimatedDurationMinutes: 2,
		totalExercises: 0,
		displayOrder: 4,
		active: true,
		requiresSubscription: false,
	},
	{
		name: "Decision Frameworks",
		slug: "decision-frameworks",
		description:
			"Learn and apply structured approaches to decision-making. Master frameworks like expected value calculation, decision matrices, pre-mortems, and reversibility analysis to make better choices in both personal and professional contexts.",
		shortDescription: "Apply structured decision-making",
		icon: "git-branch",
		color: "#10B981",
		pipelinePhase: "execution",
		learningObjectives: [
			"Select appropriate frameworks for different decision types",
			"Calculate expected value under uncertainty",
			"Use decision matrices for multi-criteria choices",
			"Conduct effective pre-mortems",
			"Distinguish reversible from irreversible decisions",
		],
		relatedModules: [
			{ moduleSlug: "execution-under-uncertainty", boostType: "strong", boostAmount: 5 },
			{ moduleSlug: "argument-evaluation", boostType: "moderate", boostAmount: 3 },
		],
		estimatedDurationMinutes: 2,
		totalExercises: 0,
		displayOrder: 5,
		active: true,
		requiresSubscription: false,
	},
	{
		name: "Execution Under Uncertainty",
		slug: "execution-under-uncertainty",
		description:
			"Develop confidence and skill in making decisions when information is incomplete. Learn to act decisively despite ambiguity, calibrate your confidence, know when to gather more data vs. commit, and course-correct as new information emerges.",
		shortDescription: "Decide and act with incomplete information",
		icon: "zap",
		color: "#EC4899",
		pipelinePhase: "execution",
		learningObjectives: [
			"Make timely decisions with incomplete information",
			"Calibrate confidence appropriately",
			"Know when to gather more data vs. act",
			"Implement decisions while monitoring for course correction",
			"Manage decision fatigue and analysis paralysis",
		],
		relatedModules: [
			{ moduleSlug: "decision-frameworks", boostType: "strong", boostAmount: 5 },
			{ moduleSlug: "bias-recognition", boostType: "moderate", boostAmount: 3 },
		],
		estimatedDurationMinutes: 2,
		totalExercises: 0,
		displayOrder: 6,
		active: true,
		requiresSubscription: false,
	},
];

/**
 * Seeds the 6 core skill modules into the database.
 * Uses upsert (onConflictDoUpdate) on slug for idempotent re-runs.
 */
export async function seedModules(): Promise<void> {
	console.log("Seeding modules...");

	for (const mod of skillModules) {
		await db
			.insert(module)
			.values(mod)
			.onConflictDoUpdate({
				target: module.slug,
				set: {
					name: mod.name,
					description: mod.description,
					shortDescription: mod.shortDescription,
					icon: mod.icon,
					color: mod.color,
					pipelinePhase: mod.pipelinePhase,
					learningObjectives: mod.learningObjectives,
					relatedModules: mod.relatedModules,
					estimatedDurationMinutes: mod.estimatedDurationMinutes,
					displayOrder: mod.displayOrder,
					active: mod.active,
					requiresSubscription: mod.requiresSubscription,
					updatedAt: new Date(),
				},
			});
	}

	console.log(`Seeded ${skillModules.length} modules`);
}
