/**
 * Jobs Service
 *
 * API calls for background jobs management
 */

import { api } from "@/lib/api";
import type { JobActionResponse, JobsListResponse } from "../jobs.types";

const BASE_URL = "/admin/jobs";

/**
 * Fetch all jobs status
 */
export async function fetchJobs(): Promise<JobsListResponse> {
	return api<JobsListResponse>(BASE_URL);
}

/**
 * Trigger a job manually
 */
export async function triggerJob(jobName: string): Promise<JobActionResponse> {
	return api<JobActionResponse>(`${BASE_URL}/${jobName}/trigger`, {
		method: "POST",
	});
}

/**
 * Start a stopped job
 */
export async function startJob(jobName: string): Promise<JobActionResponse> {
	return api<JobActionResponse>(`${BASE_URL}/${jobName}/start`, {
		method: "POST",
	});
}

/**
 * Stop a running job
 */
export async function stopJob(jobName: string): Promise<JobActionResponse> {
	return api<JobActionResponse>(`${BASE_URL}/${jobName}/stop`, {
		method: "POST",
	});
}

/**
 * Run daily batch for a specific user
 */
export async function runDailyBatchForUser(userId: string): Promise<JobActionResponse> {
	return api<JobActionResponse>(`${BASE_URL}/daily-batch/user`, {
		method: "POST",
		body: JSON.stringify({ userId }),
	});
}

/**
 * Run streak update for a specific user
 */
export async function runStreakUpdateForUser(userId: string): Promise<JobActionResponse> {
	return api<JobActionResponse>(`${BASE_URL}/streak-update/user`, {
		method: "POST",
		body: JSON.stringify({ userId }),
	});
}
