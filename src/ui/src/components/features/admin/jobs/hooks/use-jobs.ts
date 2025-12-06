/**
 * Jobs Hooks
 *
 * React Query hooks for jobs management
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
	fetchJobs,
	runDailyBatchForUser,
	runStreakUpdateForUser,
	startJob,
	stopJob,
	triggerJob,
} from "../services";

const JOBS_QUERY_KEY = ["admin", "jobs"];

/**
 * Fetch all jobs
 */
export function useJobs() {
	return useQuery({
		queryKey: JOBS_QUERY_KEY,
		queryFn: fetchJobs,
		refetchInterval: 30000, // Refresh every 30 seconds
	});
}

/**
 * Trigger a job manually
 */
export function useTriggerJob() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: triggerJob,
		onSuccess: (_data, jobName) => {
			toast.success(`Job "${jobName}" triggered successfully`);
			queryClient.invalidateQueries({ queryKey: JOBS_QUERY_KEY });
		},
		onError: (error: Error) => {
			toast.error(`Failed to trigger job: ${error.message}`);
		},
	});
}

/**
 * Start a stopped job
 */
export function useStartJob() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: startJob,
		onSuccess: (_data, jobName) => {
			toast.success(`Job "${jobName}" started`);
			queryClient.invalidateQueries({ queryKey: JOBS_QUERY_KEY });
		},
		onError: (error: Error) => {
			toast.error(`Failed to start job: ${error.message}`);
		},
	});
}

/**
 * Stop a running job
 */
export function useStopJob() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: stopJob,
		onSuccess: (_data, jobName) => {
			toast.success(`Job "${jobName}" stopped`);
			queryClient.invalidateQueries({ queryKey: JOBS_QUERY_KEY });
		},
		onError: (error: Error) => {
			toast.error(`Failed to stop job: ${error.message}`);
		},
	});
}

/**
 * Run daily batch for a specific user
 */
export function useRunDailyBatchForUser() {
	return useMutation({
		mutationFn: runDailyBatchForUser,
		onSuccess: () => {
			toast.success("Daily batch run completed for user");
		},
		onError: (error: Error) => {
			toast.error(`Failed to run daily batch: ${error.message}`);
		},
	});
}

/**
 * Run streak update for a specific user
 */
export function useRunStreakUpdateForUser() {
	return useMutation({
		mutationFn: runStreakUpdateForUser,
		onSuccess: () => {
			toast.success("Streak update completed for user");
		},
		onError: (error: Error) => {
			toast.error(`Failed to run streak update: ${error.message}`);
		},
	});
}
