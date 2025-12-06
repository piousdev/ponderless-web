"use client";

import { ErrorBoundary } from "@/components/features/common";
import { QueryProvider } from "@/lib/query";
import type { ExercisePageContentProps } from "./exercise-page-content.types";
import { ExerciseSessionPage } from "./exercise-session-page";

/**
 * Get return URL based on entry point
 */
function getReturnUrl(entryPoint?: string): string {
	switch (entryPoint) {
		case "daily_assignment":
			return "/dashboard";
		case "module_practice":
			return "/practice";
		case "assessment":
			return "/dashboard";
		default:
			return "/dashboard";
	}
}

/**
 * Exercise page content wrapper for Astro pages
 *
 * This component wraps ExerciseSessionPage with the necessary providers
 * and handles navigation callbacks.
 *
 * @example
 * ```astro
 * <ExercisePageContent
 *   client:load
 *   user={user}
 *   sessionId={sessionId}
 *   entryPoint="daily_assignment"
 * />
 * ```
 */
export function ExercisePageContent({
	user: _user,
	sessionId,
	entryPoint,
}: ExercisePageContentProps) {
	const returnUrl = getReturnUrl(entryPoint);

	const handleComplete = () => {
		window.location.href = returnUrl;
	};

	const handleAbandon = () => {
		window.location.href = "/practice";
	};

	const handleDashboard = () => {
		window.location.href = "/dashboard";
	};

	return (
		<ErrorBoundary>
			<QueryProvider>
				<ExerciseSessionPage
					sessionId={sessionId}
					entryPoint={entryPoint}
					onComplete={handleComplete}
					onAbandon={handleAbandon}
					onDashboard={handleDashboard}
				/>
			</QueryProvider>
		</ErrorBoundary>
	);
}
