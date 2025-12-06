/**
 * Pipeline phase for modules
 */
export type PipelinePhase = "generation" | "analysis" | "execution";

/**
 * Module progress status
 */
export type ModuleStatus = "not_started" | "in_progress" | "completed";

/**
 * Milestone levels (3, 6, 9, 10)
 */
export type MilestoneLevel = 3 | 6 | 9 | 10;

/**
 * Milestone badge names
 */
export type MilestoneBadge = "foundation" | "developing" | "proficient" | "mastery";

/**
 * Milestone data
 */
export type Milestone = Readonly<{
	level: MilestoneLevel;
	badge: MilestoneBadge;
	reachedAt: string | null;
}>;

/**
 * Milestones reached record
 */
export type MilestonesReached = Readonly<{
	level3?: { reachedAt: string };
	level6?: { reachedAt: string };
	level9?: { reachedAt: string };
	level10?: { reachedAt: string };
}>;

/**
 * Module basic info
 */
export type Module = Readonly<{
	id: string;
	name: string;
	slug: string;
	description: string;
	shortDescription: string | null;
	icon: string | null;
	color: string | null;
	pipelinePhase: PipelinePhase;
	estimatedDurationMinutes: number;
	totalExercises: number;
	displayOrder: number;
	active: boolean;
}>;

/**
 * User's progress in a single module
 */
export type ModuleProgressData = Readonly<{
	moduleId: string;
	module: Module;
	currentLevel: number;
	levelProgress: number;
	exercisesCompleted: number;
	exercisesAvailable: number;
	totalScore: number;
	maxPossibleScore: number;
	averageScorePercentage: number | null;
	totalDurationSeconds: number;
	status: ModuleStatus;
	startedAt: string | null;
	lastActivityAt: string | null;
	milestonesReached: MilestonesReached;
}>;

/**
 * Response from GET /api/modules/progress
 */
export type ModulesProgressResponse = Readonly<{
	success: true;
	progress: readonly ModuleProgressData[];
	summary: {
		totalModules: number;
		modulesStarted: number;
		modulesCompleted: number;
		overallProgress: number;
	};
}>;

/**
 * Response from GET /api/modules/:slug/progress
 */
export type SingleModuleProgressResponse = Readonly<{
	success: true;
	progress: ModuleProgressData;
}>;
