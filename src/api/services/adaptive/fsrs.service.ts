/**
 * FSRS Service
 *
 * Wraps the ts-fsrs library to provide spaced repetition scheduling
 * for exercises based on individual memory patterns.
 *
 * FSRS (Free Spaced Repetition Scheduler) is a modern algorithm that:
 * - Adapts intervals based on individual recall probability
 * - Uses a forgetting curve model calibrated per-user
 * - Is backed by academic research and proven more effective than SM-2
 */

import { and, eq, lte } from "drizzle-orm";
import {
	type Card,
	createEmptyCard,
	type FSRSParameters,
	fsrs,
	type Grade,
	generatorParameters,
	Rating,
	State,
} from "ts-fsrs";
import { db } from "../../db";
import { exercise, exerciseFsrsState } from "../../db/schema";
import { logger } from "../../lib/logger";

/**
 * FSRS parameters optimized for exercise-based learning.
 * These can be personalized per-user in the future.
 */
const DEFAULT_FSRS_PARAMS: Partial<FSRSParameters> = {
	enable_fuzz: true, // Add randomness to prevent clustering
	enable_short_term: true, // Support learning phase
	maximum_interval: 365, // Cap at 1 year
	request_retention: 0.9, // Target 90% recall probability
};

/**
 * Map exercise score (0-100) to FSRS Grade.
 * This converts performance-based scoring to memory-based rating.
 * Returns Grade (excludes Rating.Manual) for use with fsrs.next().
 */
export function scoreToRating(score: number): Grade {
	if (score >= 90) return Rating.Easy; // Mastered - easy recall
	if (score >= 70) return Rating.Good; // Proficient - good recall
	if (score >= 50) return Rating.Hard; // Developing - hard but recalled
	return Rating.Again; // Struggling - failed to recall
}

/**
 * Map FSRS State enum to database state string.
 */
function stateToDbState(state: State): "new" | "learning" | "review" | "relearning" {
	switch (state) {
		case State.New:
			return "new";
		case State.Learning:
			return "learning";
		case State.Review:
			return "review";
		case State.Relearning:
			return "relearning";
		default:
			return "new";
	}
}

/**
 * Map database state string to FSRS State enum.
 */
function dbStateToState(state: string): State {
	switch (state) {
		case "learning":
			return State.Learning;
		case "review":
			return State.Review;
		case "relearning":
			return State.Relearning;
		default:
			return State.New;
	}
}

/**
 * Create FSRS instance with default or custom parameters.
 */
export function createFsrsInstance(params?: Partial<FSRSParameters>) {
	const mergedParams = generatorParameters({ ...DEFAULT_FSRS_PARAMS, ...params });
	return fsrs(mergedParams);
}

/**
 * Get or create FSRS card state for a user-exercise pair.
 */
export async function getOrCreateFsrsState(
	userId: string,
	exerciseId: string
): Promise<typeof exerciseFsrsState.$inferSelect> {
	// Try to get existing state
	const [existing] = await db
		.select()
		.from(exerciseFsrsState)
		.where(and(eq(exerciseFsrsState.userId, userId), eq(exerciseFsrsState.exerciseId, exerciseId)))
		.limit(1);

	if (existing) {
		return existing;
	}

	// Create new state with empty card
	const emptyCard = createEmptyCard();
	const now = new Date();

	const [newState] = await db
		.insert(exerciseFsrsState)
		.values({
			userId,
			exerciseId,
			stability: emptyCard.stability.toString(),
			difficulty: emptyCard.difficulty.toString(),
			due: now,
			state: "new",
			learningSteps: emptyCard.learning_steps,
			reps: emptyCard.reps,
			lapses: emptyCard.lapses,
			elapsedDays: emptyCard.elapsed_days,
			scheduledDays: emptyCard.scheduled_days,
		})
		.returning();

	if (!newState) {
		throw new Error("Failed to create FSRS state");
	}

	return newState;
}

/**
 * Convert database state to ts-fsrs Card object.
 */
export function dbStateToCard(state: typeof exerciseFsrsState.$inferSelect): Card {
	return {
		due: state.due,
		stability: Number.parseFloat(state.stability),
		difficulty: Number.parseFloat(state.difficulty),
		elapsed_days: state.elapsedDays,
		scheduled_days: state.scheduledDays,
		learning_steps: state.learningSteps,
		reps: state.reps,
		lapses: state.lapses,
		state: dbStateToState(state.state),
		last_review: state.lastReview ?? undefined,
	};
}

/**
 * Update FSRS state after an exercise attempt.
 * This is the core scheduling function that determines when the user
 * should review the exercise next.
 */
export async function updateFsrsStateAfterAttempt(
	userId: string,
	exerciseId: string,
	score: number,
	reviewDate: Date = new Date()
): Promise<{
	nextDue: Date;
	stability: number;
	difficulty: number;
	state: string;
}> {
	const fsrsInstance = createFsrsInstance();
	const rating = scoreToRating(score);

	// Get current state
	const currentState = await getOrCreateFsrsState(userId, exerciseId);
	const card = dbStateToCard(currentState);

	// Schedule next review using next() which directly returns for a specific rating
	const result = fsrsInstance.next(card, reviewDate, rating);
	const newCard = result.card;

	// Calculate retrievability (probability of recall)
	const retrievability = fsrsInstance.get_retrievability(newCard, reviewDate);

	// Update database
	await db
		.update(exerciseFsrsState)
		.set({
			stability: newCard.stability.toString(),
			difficulty: newCard.difficulty.toString(),
			due: newCard.due,
			lastReview: reviewDate,
			state: stateToDbState(newCard.state),
			learningSteps: newCard.learning_steps,
			reps: newCard.reps,
			lapses: newCard.lapses,
			elapsedDays: newCard.elapsed_days,
			scheduledDays: newCard.scheduled_days,
			lastRating: rating,
			lastScore: score,
			retrievability: retrievability?.toString() ?? null,
			updatedAt: new Date(),
		})
		.where(eq(exerciseFsrsState.id, currentState.id));

	logger.debug(
		{
			userId,
			exerciseId,
			score,
			rating: Rating[rating],
			nextDue: newCard.due,
			stability: newCard.stability,
		},
		"FSRS state updated after attempt"
	);

	return {
		nextDue: newCard.due,
		stability: newCard.stability,
		difficulty: newCard.difficulty,
		state: stateToDbState(newCard.state),
	};
}

/**
 * Get exercises due for review for a user.
 * Returns exercises where the due date has passed or is today.
 */
export async function getDueExercises(
	userId: string,
	moduleId?: string,
	limit: number = 10
): Promise<
	Array<{
		exerciseId: string;
		due: Date;
		stability: number;
		difficulty: number;
		state: string;
		overdueDays: number;
		exercise: {
			id: string;
			title: string;
			slug: string;
			moduleId: string;
			level: number;
			difficultyScore: number;
		};
	}>
> {
	const now = new Date();

	const query = db
		.select({
			state: exerciseFsrsState,
			exercise: {
				id: exercise.id,
				title: exercise.title,
				slug: exercise.slug,
				moduleId: exercise.moduleId,
				level: exercise.level,
				difficultyScore: exercise.difficultyScore,
			},
		})
		.from(exerciseFsrsState)
		.innerJoin(exercise, eq(exerciseFsrsState.exerciseId, exercise.id))
		.where(
			and(
				eq(exerciseFsrsState.userId, userId),
				lte(exerciseFsrsState.due, now),
				eq(exercise.active, true),
				moduleId ? eq(exercise.moduleId, moduleId) : undefined
			)
		)
		.orderBy(exerciseFsrsState.due)
		.limit(limit);

	const results = await query;

	return results.map((r) => ({
		exerciseId: r.state.exerciseId,
		due: r.state.due,
		stability: Number.parseFloat(r.state.stability),
		difficulty: Number.parseFloat(r.state.difficulty),
		state: r.state.state,
		overdueDays: Math.floor((now.getTime() - r.state.due.getTime()) / (24 * 60 * 60 * 1000)),
		exercise: r.exercise,
	}));
}

/**
 * Get all FSRS states for a user, optionally filtered by module.
 */
export async function getUserFsrsStates(
	userId: string,
	moduleId?: string
): Promise<Array<typeof exerciseFsrsState.$inferSelect>> {
	if (moduleId) {
		// Need to join with exercise to filter by module
		const results = await db
			.select({ state: exerciseFsrsState })
			.from(exerciseFsrsState)
			.innerJoin(exercise, eq(exerciseFsrsState.exerciseId, exercise.id))
			.where(and(eq(exerciseFsrsState.userId, userId), eq(exercise.moduleId, moduleId)));

		return results.map((r) => r.state);
	}

	return db.select().from(exerciseFsrsState).where(eq(exerciseFsrsState.userId, userId));
}

/**
 * Calculate average retrievability across all exercises for a user.
 * This gives a measure of how well the user is retaining learned material.
 */
export async function calculateAverageRetrievability(
	userId: string,
	moduleId?: string
): Promise<number | null> {
	const states = await getUserFsrsStates(userId, moduleId);

	if (states.length === 0) return null;

	const fsrsInstance = createFsrsInstance();
	const now = new Date();

	let totalRetrievability = 0;
	let count = 0;

	for (const state of states) {
		if (state.state !== "new") {
			const card = dbStateToCard(state);
			const retrievability = fsrsInstance.get_retrievability(card, now, false);
			if (retrievability !== undefined) {
				totalRetrievability += retrievability;
				count++;
			}
		}
	}

	return count > 0 ? totalRetrievability / count : null;
}

/**
 * Get exercise count by FSRS state for a user.
 */
export async function getFsrsStateStats(
	userId: string,
	moduleId?: string
): Promise<{
	new: number;
	learning: number;
	review: number;
	relearning: number;
	total: number;
	dueNow: number;
}> {
	const states = await getUserFsrsStates(userId, moduleId);
	const now = new Date();

	const stats = {
		new: 0,
		learning: 0,
		review: 0,
		relearning: 0,
		total: states.length,
		dueNow: 0,
	};

	for (const state of states) {
		switch (state.state) {
			case "new":
				stats.new++;
				break;
			case "learning":
				stats.learning++;
				break;
			case "review":
				stats.review++;
				break;
			case "relearning":
				stats.relearning++;
				break;
		}

		if (state.due <= now) {
			stats.dueNow++;
		}
	}

	return stats;
}
