import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	ApiSession,
	Session,
	SessionsResponse,
} from "@/components/features/settings/security/components/sessions-list/sessions-list.types";
import { apiClient } from "@/lib/api";

/**
 * Query keys for sessions
 */
export const sessionsQueryKey = {
	all: ["sessions"] as const,
	list: ["sessions", "list"] as const,
} as const;

/**
 * Parse user agent string to extract browser and OS info
 */
function parseUserAgent(userAgent: string | null): {
	browser: string;
	os: string;
	deviceName: string;
} {
	if (!userAgent) {
		return { browser: "Unknown", os: "Unknown", deviceName: "Unknown Device" };
	}

	// Detect browser
	let browser = "Unknown";
	if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) {
		browser = "Chrome";
	} else if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) {
		browser = "Safari";
	} else if (userAgent.includes("Firefox")) {
		browser = "Firefox";
	} else if (userAgent.includes("Edg")) {
		browser = "Edge";
	} else if (userAgent.includes("Opera") || userAgent.includes("OPR")) {
		browser = "Opera";
	}

	// Detect OS
	let os = "Unknown";
	let deviceName = "Unknown Device";

	if (userAgent.includes("iPhone")) {
		os = "iOS";
		deviceName = "iPhone";
	} else if (userAgent.includes("iPad")) {
		os = "iOS";
		deviceName = "iPad";
	} else if (userAgent.includes("Android")) {
		os = "Android";
		deviceName = "Android Device";
	} else if (userAgent.includes("Mac OS X") || userAgent.includes("Macintosh")) {
		os = "macOS";
		deviceName = "Mac";
	} else if (userAgent.includes("Windows")) {
		os = "Windows";
		deviceName = "Windows PC";
	} else if (userAgent.includes("Linux")) {
		os = "Linux";
		deviceName = "Linux PC";
	}

	return { browser, os, deviceName };
}

/**
 * Transform API session to UI session format
 */
function transformSession(apiSession: ApiSession): Session {
	const { browser, os, deviceName } = parseUserAgent(apiSession.userAgent);

	return {
		id: apiSession.id,
		deviceName,
		browser,
		os,
		location: "Unknown", // Location would require IP geolocation service
		ipAddress: apiSession.ipAddress ?? "Unknown",
		lastActive: new Date(apiSession.createdAt),
		isCurrent: apiSession.isCurrent,
	};
}

/**
 * Options for useSessions hook
 */
export interface UseSessionsOptions {
	readonly enabled?: boolean;
}

/**
 * Hook to fetch user sessions
 *
 * @example
 * ```tsx
 * const { data, isLoading, error } = useSessions();
 *
 * if (data) {
 *   return <SessionsList sessions={data} />;
 * }
 * ```
 */
export function useSessions(options?: UseSessionsOptions) {
	return useQuery({
		queryKey: sessionsQueryKey.list,
		queryFn: async () => {
			const response = await apiClient.get<SessionsResponse>("/sessions");
			return response.sessions.map(transformSession);
		},
		staleTime: 30 * 1000, // 30 seconds
		gcTime: 5 * 60 * 1000, // 5 minutes
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook to revoke a specific session
 *
 * @example
 * ```tsx
 * const revokeSession = useRevokeSession();
 *
 * const handleRevoke = (sessionId: string) => {
 *   revokeSession.mutate(sessionId);
 * };
 * ```
 */
export function useRevokeSession() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (sessionId: string) =>
			apiClient.delete<{ success: boolean; message: string }>(`/sessions/${sessionId}`),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: sessionsQueryKey.all });
		},
	});
}

/**
 * Hook to revoke all other sessions
 *
 * @example
 * ```tsx
 * const revokeAllSessions = useRevokeAllSessions();
 *
 * return (
 *   <Button onClick={() => revokeAllSessions.mutate()}>
 *     Sign out all other devices
 *   </Button>
 * );
 * ```
 */
export function useRevokeAllSessions() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: () => apiClient.delete<{ success: boolean; message: string }>("/sessions"),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: sessionsQueryKey.all });
		},
	});
}
