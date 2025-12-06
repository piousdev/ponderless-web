/**
 * FeatureFlagsContent Component
 *
 * Main content component for the Feature Flags admin page
 */

import { AdminPageHeader } from "@/components/features/admin";
import { QueryProvider } from "@/lib/query";
import { FeatureFlagsList } from "./components";
import type { FeatureFlagsContentProps } from "./feature-flags.types";

/**
 * FeatureFlagsContent - Main content with QueryProvider wrapper
 */
export function FeatureFlagsContent({ user: _user }: FeatureFlagsContentProps) {
	return (
		<QueryProvider>
			<FeatureFlagsContentInner />
		</QueryProvider>
	);
}

function FeatureFlagsContentInner() {
	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Feature Flags"
				description="Control feature rollouts and A/B testing"
				testId="feature-flags-header"
			/>

			<FeatureFlagsList />
		</div>
	);
}
