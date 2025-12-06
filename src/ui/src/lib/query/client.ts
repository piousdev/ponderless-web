import { isServer, QueryClient } from "@tanstack/react-query";

/**
 * Creates a new QueryClient instance with optimized defaults for SSR.
 *
 * Configuration:
 * - staleTime: 60s to avoid immediate refetch after SSR hydration
 * - gcTime: 5 minutes for cache retention
 * - retry: false to avoid spamming failed API calls
 * - refetchOnWindowFocus: false for better UX
 */
function makeQueryClient(): QueryClient {
	return new QueryClient({
		defaultOptions: {
			queries: {
				// With SSR, set staleTime above 0 to avoid refetching immediately on client
				staleTime: 60 * 1000, // 1 minute
				gcTime: 5 * 60 * 1000, // 5 minutes
				retry: false, // Don't retry failed requests - show error immediately
				refetchOnWindowFocus: false,
			},
		},
	});
}

let browserQueryClient: QueryClient | undefined;

/**
 * Gets or creates a QueryClient instance.
 *
 * - Server: Always creates a new client (avoids shared state between requests)
 * - Browser: Reuses singleton client (maintains cache across navigations)
 */
export function getQueryClient(): QueryClient {
	if (isServer) {
		// Server: always make a new query client
		return makeQueryClient();
	}

	// Browser: make a new query client if we don't already have one
	// This is important so we don't re-make a new client if React
	// suspends during the initial render
	if (!browserQueryClient) {
		browserQueryClient = makeQueryClient();
	}

	return browserQueryClient;
}
