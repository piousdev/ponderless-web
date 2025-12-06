/**
 * Jobs Types
 *
 * Type definitions for background jobs management
 */

import type { User } from "../users";

/**
 * Job status from the API
 */
export interface Job {
	readonly name: string;
	readonly enabled: boolean;
	readonly nextRun: string | null;
	readonly previousRun: string | null;
}

/**
 * API response for jobs list
 */
export interface JobsListResponse {
	readonly success: boolean;
	readonly jobs: readonly Job[];
}

/**
 * API response for single job
 */
export interface JobDetailResponse {
	readonly success: boolean;
	readonly job: Job;
}

/**
 * API response for job actions
 */
export interface JobActionResponse {
	readonly success: boolean;
	readonly message?: string;
	readonly error?: string;
	readonly triggeredAt?: string;
	readonly triggeredBy?: string;
	readonly nextRun?: string | null;
}

/**
 * Props for JobsContent component
 */
export interface JobsContentProps {
	readonly user: User;
}

/**
 * Props for JobsList component
 */
export interface JobsListProps {
	readonly jobs: readonly Job[];
	readonly isLoading?: boolean;
	readonly onTrigger: (jobName: string) => void;
	readonly onStart: (jobName: string) => void;
	readonly onStop: (jobName: string) => void;
	readonly isActionPending?: boolean;
}

/**
 * Props for JobCard component
 */
export interface JobCardProps {
	readonly job: Job;
	readonly onTrigger: () => void;
	readonly onStart: () => void;
	readonly onStop: () => void;
	readonly isActionPending?: boolean;
}

/**
 * Props for RunJobForUserDialog component
 */
export interface RunJobForUserDialogProps {
	readonly jobName: string;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSubmit: (userId: string) => void;
	readonly isPending?: boolean;
}
