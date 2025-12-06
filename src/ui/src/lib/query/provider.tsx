"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { GlobalLoadingBar } from "@/components/features/progress";
import { getQueryClient } from "./client";

export interface QueryProviderProps {
	readonly children: ReactNode;
	/** Whether to show the global loading bar. Defaults to true. */
	readonly showLoadingBar?: boolean;
}

/**
 * QueryClient provider for React islands in Astro.
 *
 * Wraps components that need access to TanStack Query hooks.
 * Uses SSR-safe client initialization.
 * Includes a global loading bar that shows when any query is fetching.
 *
 * @example
 * ```tsx
 * <QueryProvider>
 *   <Dashboard initialData={data} />
 * </QueryProvider>
 * ```
 */
export function QueryProvider({ children, showLoadingBar = true }: QueryProviderProps) {
	const queryClient = getQueryClient();

	return (
		<QueryClientProvider client={queryClient}>
			{showLoadingBar && <GlobalLoadingBar />}
			{children}
		</QueryClientProvider>
	);
}
