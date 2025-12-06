"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Component } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { ErrorBoundaryProps, ErrorBoundaryState } from "./error-boundary.types";

/**
 * Default fallback component shown when an error is caught
 */
function DefaultFallback({
	error,
	reset,
}: {
	readonly error: Error | null;
	readonly reset: () => void;
}) {
	return (
		<Card className="mx-auto max-w-md">
			<CardHeader>
				<CardTitle className="flex items-center gap-2 text-destructive">
					<AlertCircle className="h-5 w-5" />
					Something went wrong
				</CardTitle>
			</CardHeader>
			<CardContent>
				<p className="text-sm text-muted-foreground">
					An error occurred while loading this content. Please try refreshing.
				</p>
				{error && process.env.NODE_ENV === "development" && (
					<pre className="mt-4 max-h-40 overflow-auto rounded-md bg-muted p-2 text-xs">
						{error.message}
					</pre>
				)}
			</CardContent>
			<CardFooter>
				<Button onClick={reset} variant="outline" size="sm">
					<RefreshCw className="mr-2 h-4 w-4" />
					Try again
				</Button>
			</CardFooter>
		</Card>
	);
}

/**
 * Error Boundary component for catching and handling React errors
 *
 * Wraps children and displays a fallback UI when an error occurs
 *
 * @example
 * ```tsx
 * <ErrorBoundary>
 *   <DashboardContent />
 * </ErrorBoundary>
 *
 * // With custom fallback
 * <ErrorBoundary fallback={<CustomError />}>
 *   <DashboardContent />
 * </ErrorBoundary>
 * ```
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
	constructor(props: ErrorBoundaryProps) {
		super(props);
		this.state = { hasError: false, error: null };
	}

	static getDerivedStateFromError(error: Error): ErrorBoundaryState {
		return { hasError: true, error };
	}

	override componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
		// Call optional error handler
		this.props.onError?.(error, errorInfo);
	}

	handleReset = (): void => {
		this.setState({ hasError: false, error: null });
	};

	override render() {
		if (this.state.hasError) {
			// Render custom fallback if provided
			if (this.props.fallback) {
				return this.props.fallback;
			}

			// Render default fallback
			return <DefaultFallback error={this.state.error} reset={this.handleReset} />;
		}

		return this.props.children;
	}
}
