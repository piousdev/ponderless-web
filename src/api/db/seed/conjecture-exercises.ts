import { eq } from "drizzle-orm";
import { db } from "../index";
import { exercise } from "../schema/exercise";
import { module } from "../schema/module";

type InsertExercise = typeof exercise.$inferInsert;

/**
 * Conjecture Exercises - Generation phase skill.
 *
 * Conjectures are opinions or conclusions formed on the basis of incomplete information.
 * These exercises train users to:
 * - Reach beyond given information
 * - Distinguish certainty levels
 * - Form actionable, revisable beliefs
 * - Consider alternatives before committing
 */

/**
 * Exercise 1: The Quiet Colleague
 * Difficulty: Easy, Type: open_ended
 * Core Challenge: Interpersonal inference from behavioral change
 */
const quietColleagueExercise: Omit<InsertExercise, "moduleId"> = {
	title: "The Quiet Colleague",
	slug: "quiet-colleague",
	description: "Form a conjecture about a colleague's sudden change in behavior.",
	instructions:
		"Read the scenario about Maria's behavioral change. Form a conjecture about what might be happening, and identify what would strengthen or weaken your belief.",
	instructionsShort: "Infer from behavioral change",
	exerciseType: "open_ended",
	content: {
		scenario:
			"You've worked with Maria for six months. She's usually chatty and suggests lunch together a few times a week. This week, she's barely said hello, eats at her desk, and left a meeting early without explanation.",
		prompt:
			"What's one conjecture you could form about what's going on with Maria? State your conjecture, then name one thing that would make you more confident it's correct and one thing that would make you doubt it.",
		minWords: 30,
		maxWords: 200,
		hints: [
			"Remember: a conjecture reaches beyond what you directly observe",
			"Consider work, personal, or relationship factors",
			"Think about what evidence would change your mind",
		],
		explanation:
			"Good conjectures distinguish between what is observed (Maria's behavior) and what is inferred (the cause). Strong responses consider multiple possibilities and identify how to verify or falsify the conjecture.",
	},
	level: 1,
	difficultyScore: 25,
	difficulty: "easy",
	estimatedDurationSeconds: 120,
	points: 10,
	scoringType: "ai_evaluated",
	aiEvaluationEnabled: true,
	aiEvaluationPrompt: `Evaluate the conjecture response. A strong response should:
1. Reach beyond observations - doesn't just restate what's given
2. Distinguish conjecture from fact - uses provisional language
3. Consider alternatives - acknowledges other explanations exist
4. Identify verification conditions - names what would confirm or weaken the conjecture
Score 0-100 based on these criteria.`,
	tags: ["conjecture", "interpersonal", "behavioral-inference", "generation"],
	biasTypes: ["fundamental-attribution-error", "availability-bias"],
	sidebarTips: [
		"What do you actually know vs. what are you guessing?",
		"Consider at least 2-3 different explanations before settling on one",
		"Think about what would change your mind",
	],
	glossaryTerms: [
		{
			term: "Conjecture",
			definition:
				"A conclusion formed based on incomplete information — an educated guess that should be tested.",
		},
		{
			term: "Fundamental Attribution Error",
			definition:
				"The tendency to assume someone's behavior reflects their personality rather than their situation.",
		},
	],
	hasExtendedMode: true,
	extendedContent: {
		additionalPrompts: [
			"Form three distinct conjectures about what might be going on with Maria — one about her work situation, one about her personal life, and one about your relationship with her.",
			"For each conjecture, identify what evidence supports it and what evidence would weaken it.",
			"Rank them by likelihood and explain your ranking.",
		],
		deeperAnalysis:
			"Work through the full conjecture process: List everything you actually know (observations only), generate at least 4 possible explanations, identify confirmation/disconfirmation criteria for each, select your working conjecture with justification, and describe what would make you revise your view.",
	},
	isIntegrationExercise: false,
	active: true,
};

/**
 * Exercise 2: The Late Delivery
 * Difficulty: Easy, Type: scenario
 * Core Challenge: Practical reasoning under uncertainty
 */
const lateDeliveryExercise: Omit<InsertExercise, "moduleId"> = {
	title: "The Late Delivery",
	slug: "late-delivery",
	description: "Form a conjecture about a delayed package and plan your next action.",
	instructions:
		"Consider a practical situation with incomplete information. Form a conjecture about what happened and identify how you'd test it.",
	instructionsShort: "Reason about practical uncertainty",
	exerciseType: "scenario",
	content: {
		scenario:
			"You ordered a package that was supposed to arrive three days ago. The tracking hasn't updated since it left the regional facility. You need it for an event this weekend.",
		prompt:
			"What's your best conjecture about where the package is or what happened to it? What's one thing you could do to test this conjecture?",
		minWords: 25,
		maxWords: 150,
		hints: [
			"Think about what usually causes tracking to stop updating",
			"Consider what action your conjecture suggests",
			"What would change your approach if you're wrong?",
		],
		explanation:
			"Everyday conjectures should lead to action. A good response forms a testable belief and identifies a concrete next step, while acknowledging what would prompt a different approach.",
	},
	level: 1,
	difficultyScore: 20,
	difficulty: "easy",
	estimatedDurationSeconds: 120,
	points: 10,
	scoringType: "ai_evaluated",
	aiEvaluationEnabled: true,
	aiEvaluationPrompt: `Evaluate the conjecture response. A strong response should:
1. Distinguish known facts from assumptions
2. Form a testable conjecture that leads to action
3. Identify a concrete way to test the belief
4. Show awareness that the conjecture might be wrong
Score 0-100 based on these criteria.`,
	tags: ["conjecture", "practical-reasoning", "uncertainty", "generation"],
	biasTypes: ["optimism-bias", "pessimism-bias"],
	sidebarTips: [
		"Separate facts from assumptions — what do you actually know?",
		"Good conjectures lead to action — what would you do differently if your guess is wrong?",
		"Consider both optimistic and pessimistic explanations",
	],
	glossaryTerms: [
		{
			term: "Optimism Bias",
			definition: "The tendency to believe things will work out better than evidence suggests.",
		},
		{
			term: "Testable Conjecture",
			definition:
				"A guess that can be confirmed or disproven by gathering specific information or taking action.",
		},
	],
	hasExtendedMode: true,
	extendedContent: {
		additionalPrompts: [
			"Generate three conjectures: one optimistic (it will still arrive), one pessimistic (it won't), and one unexpected (something you wouldn't normally consider).",
			"For each, identify what evidence supports it and what action it would suggest.",
			"Which conjecture should guide your behavior this week, and why?",
		],
		deeperAnalysis:
			"Map out your reasoning: What do you actually know vs. assume? List 5+ possible explanations. What information would help narrow down? What's your contingency plan? At what point would you abandon your current conjecture?",
	},
	isIntegrationExercise: false,
	active: true,
};

/**
 * Exercise 3: The Pricing Puzzle
 * Difficulty: Medium, Type: open_ended
 * Core Challenge: Multiple variables, separating correlation from causation
 */
const pricingPuzzleExercise: Omit<InsertExercise, "moduleId"> = {
	title: "The Pricing Puzzle",
	slug: "pricing-puzzle",
	description: "Form a conjecture about why sales dropped when multiple factors changed.",
	instructions:
		"Analyze a business scenario with multiple confounding variables. Form a conjecture while acknowledging the complexity.",
	instructionsShort: "Reason through multiple variables",
	exerciseType: "open_ended",
	content: {
		scenario:
			"You run a small online shop. Last month you raised prices by 15% on your best-selling product. Sales volume dropped by 30%, but two competitors also raised their prices around the same time. A new review site also published a lukewarm review of your product mid-month.",
		prompt:
			"What's your primary conjecture about why sales dropped? Why is this more likely than the other possible explanations?",
		minWords: 40,
		maxWords: 250,
		hints: [
			"Multiple factors changed — which is most likely causal?",
			"Consider timing and magnitude of each factor",
			"What would you need to know to be more certain?",
		],
		explanation:
			"When multiple factors change simultaneously, strong reasoners weigh evidence carefully, acknowledge ambiguity, separate correlation from causation, and propose ways to verify their conjecture.",
	},
	level: 3,
	difficultyScore: 50,
	difficulty: "medium",
	estimatedDurationSeconds: 180,
	points: 15,
	scoringType: "ai_evaluated",
	aiEvaluationEnabled: true,
	aiEvaluationPrompt: `Evaluate the conjecture response. A strong response should:
1. Weigh multiple factors rather than latching onto one
2. Acknowledge ambiguity about causation
3. Separate correlation (timing coincidence) from causation
4. Propose a way to verify or distinguish between explanations
5. Show awareness of evidence that complicates the primary conjecture
Score 0-100 based on these criteria.`,
	tags: ["conjecture", "business", "causation", "multiple-variables", "generation"],
	biasTypes: ["post-hoc-rationalization", "anchoring", "confirmation-bias"],
	sidebarTips: [
		"When many things change at once, resist jumping to the most obvious cause",
		"Just because events happened together doesn't mean one caused the other",
		"Ask: what would I need to see to rule out each explanation?",
	],
	glossaryTerms: [
		{
			term: "Correlation vs. Causation",
			definition:
				"Two things happening together (correlation) doesn't prove one caused the other. Look for evidence of a direct link.",
		},
		{
			term: "Confounding Variables",
			definition:
				"Other factors that might explain a result, making it hard to pinpoint the true cause.",
		},
		{
			term: "Post-hoc Rationalization",
			definition:
				"Constructing an explanation after the fact that feels right but may not be accurate.",
		},
	],
	hasExtendedMode: true,
	extendedContent: {
		additionalPrompts: [
			"You have three possible explanations: price sensitivity, competitive pressure, and reputation damage. For each, assess how well it explains the 30% drop.",
			"Identify what evidence supports and contradicts each explanation.",
			"Describe what would confirm each one, then state which you'd act on first and why.",
		],
		deeperAnalysis:
			"Perform a structured conjecture analysis: Separate facts from timing coincidences. Generate at least 4 distinct hypotheses (including combinations). Rate each for explanatory power, evidence strength, and testability (1-5). Design a simple test for the best hypothesis. Define your 'abort criteria' for abandoning it.",
	},
	isIntegrationExercise: false,
	active: true,
};

/**
 * Exercise 4: The Silent Interviewer
 * Difficulty: Medium, Type: scenario
 * Core Challenge: Interpreting ambiguous social signals, avoiding bias
 */
const silentInterviewerExercise: Omit<InsertExercise, "moduleId"> = {
	title: "The Silent Interviewer",
	slug: "silent-interviewer",
	description: "Form competing conjectures about an ambiguous interview experience.",
	instructions:
		"Interpret ambiguous social signals without falling into catastrophizing or wishful thinking. Generate competing interpretations.",
	instructionsShort: "Interpret ambiguous signals",
	exerciseType: "scenario",
	content: {
		scenario:
			'You just finished a job interview. The interviewer asked sharp questions for the first 20 minutes, then seemed to check out — shorter responses, glancing at the clock, ended 10 minutes early. She said, "We\'ll be in touch," with a flat tone.',
		prompt:
			"Form a conjecture about how the interview went. What's the strongest evidence for your view? What's one alternative interpretation of the same evidence?",
		minWords: 35,
		maxWords: 200,
		hints: [
			"The same behavior can have multiple explanations",
			"Avoid both catastrophizing and wishful thinking",
			"What would you look for in follow-up to know which interpretation is correct?",
		],
		explanation:
			"Ambiguous social signals invite interpretation bias. Strong reasoners separate observation from interpretation, consider both positive and negative explanations, and identify what follow-up information would clarify the situation.",
	},
	level: 3,
	difficultyScore: 55,
	difficulty: "medium",
	estimatedDurationSeconds: 180,
	points: 15,
	scoringType: "ai_evaluated",
	aiEvaluationEnabled: true,
	aiEvaluationPrompt: `Evaluate the conjecture response. A strong response should:
1. Clearly separate observation from interpretation
2. Generate multiple explanations (not just negative or just positive)
3. Avoid catastrophizing or wishful thinking
4. Identify evidence that supports the primary conjecture
5. Name an alternative interpretation of the same evidence
Score 0-100 based on these criteria.`,
	tags: ["conjecture", "social-inference", "ambiguity", "interviews", "generation"],
	biasTypes: ["negativity-bias", "optimism-bias", "fundamental-attribution-error"],
	sidebarTips: [
		"The same behavior can have many explanations — avoid locking into the first one",
		"Balance between catastrophizing (worst case) and wishful thinking (best case)",
		"What additional information would help you know which interpretation is right?",
	],
	glossaryTerms: [
		{
			term: "Negativity Bias",
			definition:
				"The tendency to interpret ambiguous situations negatively, giving more weight to potential bad outcomes.",
		},
		{
			term: "Ambiguous Signals",
			definition:
				"Information that could reasonably be interpreted multiple ways without clear evidence for one interpretation.",
		},
	],
	hasExtendedMode: true,
	extendedContent: {
		additionalPrompts: [
			"The interviewer's behavior changed at the 20-minute mark. Generate conjectures for why: one related to you, one related to her, and one related to the role.",
			"For each, identify the implications and what you could learn from follow-up.",
			"Which conjecture would change your post-interview actions, and how?",
		],
		deeperAnalysis:
			"Full post-interview analysis: List observable facts (no interpretation). List your interpretations (clearly labeled). Generate 4+ explanations for the behavior shift. Assess each for likelihood and testability. Plan follow-up actions. Define signals that would confirm or disconfirm your working conjecture.",
	},
	isIntegrationExercise: false,
	active: true,
};

/**
 * Exercise 5: The Strategy Shift
 * Difficulty: Hard, Type: open_ended
 * Core Challenge: Organizational uncertainty, multiple inference levels
 */
const strategyShiftExercise: Omit<InsertExercise, "moduleId"> = {
	title: "The Strategy Shift",
	slug: "strategy-shift",
	description:
		"Form conjectures at multiple levels about organizational change under high uncertainty.",
	instructions:
		"Navigate organizational ambiguity by forming conjectures at company, team, and personal levels while managing uncertainty.",
	instructionsShort: "Multi-level organizational inference",
	exerciseType: "open_ended",
	content: {
		scenario:
			"Your company's leadership announced a \"strategic pivot\" last week. They're cutting two product lines, investing heavily in a third, and hiring for roles that didn't exist before. The CEO's memo was optimistic, but three senior managers resigned within days of the announcement. Slack is quieter than usual. Your team hasn't received any direct communication about how this affects your work.",
		prompt:
			"What's your primary conjecture about what's actually happening at the company? What single piece of additional information would most change your confidence in this view?",
		minWords: 50,
		maxWords: 300,
		hints: [
			"Distinguish announced facts from inferred meaning",
			"Consider what the ambiguous signals (resignations, silence) might indicate",
			"What information would most reduce your uncertainty?",
		],
		explanation:
			"High-uncertainty organizational situations require holding multiple levels of inference simultaneously. Strong reasoners distinguish facts from interpretation, generate a range of possibilities, and identify specific signals that would update their view.",
	},
	level: 5,
	difficultyScore: 75,
	difficulty: "hard",
	estimatedDurationSeconds: 240,
	points: 20,
	scoringType: "ai_evaluated",
	aiEvaluationEnabled: true,
	aiEvaluationPrompt: `Evaluate the conjecture response. A strong response should:
1. Handle ambiguity without false certainty
2. Distinguish between what's announced (facts) and what's inferred
3. Acknowledge multiple possible interpretations
4. Identify specific information that would update the view
5. Generate possibilities ranging from optimistic to pessimistic
6. Not panic or dismiss the situation entirely
Score 0-100 based on these criteria.`,
	tags: ["conjecture", "organizational", "uncertainty", "multi-level-inference", "generation"],
	biasTypes: ["negativity-bias", "groupthink", "authority-bias", "availability-bias"],
	sidebarTips: [
		"Distinguish what was officially announced from what you're inferring",
		"Ambiguous signals (silence, resignations) can mean many things — don't assume",
		"Think at multiple levels: company, team, and personal impact",
		"What single piece of information would most reduce your uncertainty?",
	],
	glossaryTerms: [
		{
			term: "Multi-level Inference",
			definition:
				"Forming conclusions at different scales (organization, team, individual) that may all be affected differently.",
		},
		{
			term: "Authority Bias",
			definition:
				"The tendency to accept information from authority figures without critical evaluation.",
		},
		{
			term: "Groupthink",
			definition:
				"When a group reaches consensus without critically testing or evaluating ideas, often suppressing dissent.",
		},
	],
	hasExtendedMode: true,
	extendedContent: {
		additionalPrompts: [
			"Generate conjectures at three levels: Company (what does this pivot mean for the business?), Team (how will this affect your team's work?), Personal (what does this mean for your role?).",
			"For each level, identify your working conjecture, the evidence behind it, and the key uncertainties.",
			"How do the three levels connect?",
		],
		deeperAnalysis:
			"Structured uncertainty analysis: Inventory what you actually know (announced facts only). Identify what you're inferring. Analyze ambiguous signals (resignations, silence) — what might each mean? Generate 5+ explanations from optimistic to pessimistic. Stress-test your top 2 hypotheses. Define specific events that would cause you to revise your view.",
	},
	isIntegrationExercise: false,
	active: true,
};

/**
 * All conjecture exercises
 */
const conjectureExercises: Omit<InsertExercise, "moduleId">[] = [
	quietColleagueExercise,
	lateDeliveryExercise,
	pricingPuzzleExercise,
	silentInterviewerExercise,
	strategyShiftExercise,
];

/**
 * Seeds the Conjecture exercises into the Hypothesis Generation module.
 */
export async function seedConjectureExercises(): Promise<void> {
	console.log("Seeding Conjecture exercises...");

	// Conjecture exercises belong to Hypothesis Generation module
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

	for (const ex of conjectureExercises) {
		await db
			.insert(exercise)
			.values({ ...ex, moduleId })
			.onConflictDoUpdate({
				target: [exercise.moduleId, exercise.slug],
				set: {
					title: ex.title,
					description: ex.description,
					instructions: ex.instructions,
					instructionsShort: ex.instructionsShort,
					exerciseType: ex.exerciseType,
					content: ex.content,
					level: ex.level,
					difficultyScore: ex.difficultyScore,
					difficulty: ex.difficulty,
					estimatedDurationSeconds: ex.estimatedDurationSeconds,
					points: ex.points,
					scoringType: ex.scoringType,
					aiEvaluationEnabled: ex.aiEvaluationEnabled,
					aiEvaluationPrompt: ex.aiEvaluationPrompt,
					tags: ex.tags,
					biasTypes: ex.biasTypes,
					sidebarTips: ex.sidebarTips,
					glossaryTerms: ex.glossaryTerms,
					hasExtendedMode: ex.hasExtendedMode,
					extendedContent: ex.extendedContent,
					isIntegrationExercise: ex.isIntegrationExercise,
					active: ex.active,
					updatedAt: new Date(),
				},
			});
	}

	console.log(`Seeded ${conjectureExercises.length} Conjecture exercises`);
}
