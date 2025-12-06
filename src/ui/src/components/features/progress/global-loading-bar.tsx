"use client";

import { useIsFetching } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { TopProgressBar } from "./top-progress-bar";

/**
 * Global loading bar that automatically shows when any React Query is fetching.
 *
 * Uses TanStack Query's useIsFetching hook to detect background fetching
 * and displays a progress bar at the top of the viewport that fills from left to right.
 *
 * The progress simulates loading by:
 * - Starting at 10% when fetching begins
 * - Gradually increasing to 90% while loading
 * - Completing to 100% when all queries finish
 *
 * Must be used within a QueryClientProvider.
 *
 * @example
 * ```tsx
 * <QueryProvider>
 *   <GlobalLoadingBar />
 *   <App />
 * </QueryProvider>
 * ```
 */
export function GlobalLoadingBar() {
	const isFetching = useIsFetching();
	const [progress, setProgress] = useState(0);
	const [visible, setVisible] = useState(false);
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

	useEffect(() => {
		if (isFetching > 0) {
			// Start loading
			setVisible(true);
			setProgress(10);

			// Clear any existing interval
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
			}

			// Gradually increase progress (simulates loading)
			intervalRef.current = setInterval(() => {
				setProgress((prev) => {
					// Slow down as we approach 90%
					if (prev >= 90) return prev;
					if (prev >= 70) return prev + 0.5;
					if (prev >= 50) return prev + 1;
					return prev + 2;
				});
			}, 100);
		} else if (visible) {
			// Finish loading
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
				intervalRef.current = null;
			}

			// Complete to 100%
			setProgress(100);

			// Hide after completion animation
			const timeout = setTimeout(() => {
				setVisible(false);
				setProgress(0);
			}, 300);

			return () => clearTimeout(timeout);
		}

		return () => {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
			}
		};
	}, [isFetching, visible]);

	return <TopProgressBar progress={progress} visible={visible} />;
}
