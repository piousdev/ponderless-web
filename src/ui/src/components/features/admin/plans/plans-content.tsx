/**
 * PlansContent Component
 *
 * Main content component for the Plans admin page
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdminPageHeader } from "@/components/features/admin";
import { PlansList } from "./components";
import type { PlansContentProps } from "./plans.types";

// Create a client for this component tree
const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 1000 * 60 * 5, // 5 minutes
			refetchOnWindowFocus: false,
		},
	},
});

function PlansContentInner({ user: _user }: PlansContentProps) {
	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Subscription Plans"
				description="Manage subscription plans, pricing, and features"
				testId="plans-header"
			/>
			<PlansList />
		</div>
	);
}

export function PlansContent(props: PlansContentProps) {
	return (
		<QueryClientProvider client={queryClient}>
			<PlansContentInner {...props} />
		</QueryClientProvider>
	);
}
