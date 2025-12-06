import type { User } from "better-auth";
import type { SessionEntryPoint } from "../exercise.types";

/**
 * Props for ExercisePageContent wrapper component
 */
export interface ExercisePageContentProps {
	/** User object from auth */
	readonly user: User;
	/** Session ID to load */
	readonly sessionId: string;
	/** Entry point for navigation (affects "Done" redirect) */
	readonly entryPoint?: SessionEntryPoint;
}
