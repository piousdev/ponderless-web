import type { ReactNode } from "react";

/**
 * Error Boundary props
 */
export interface ErrorBoundaryProps {
	/** Child components to wrap */
	readonly children: ReactNode;
	/** Custom fallback component */
	readonly fallback?: ReactNode;
	/** Callback when error is caught */
	readonly onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
}

/**
 * Error Boundary state
 */
export interface ErrorBoundaryState {
	readonly hasError: boolean;
	readonly error: Error | null;
}
