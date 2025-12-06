/**
 * SettingsContent Component
 *
 * Main content component for the Settings admin page
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdminPageHeader } from "@/components/features/admin";
import { SettingsList } from "./components";
import type { SettingsContentProps } from "./settings.types";

// Create a client for this component tree
const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 1000 * 60 * 5, // 5 minutes
			refetchOnWindowFocus: false,
		},
	},
});

function SettingsContentInner({ user: _user }: SettingsContentProps) {
	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="System Settings"
				description="Configure system-wide settings and preferences"
				testId="settings-header"
			/>
			<SettingsList />
		</div>
	);
}

export function SettingsContent(props: SettingsContentProps) {
	return (
		<QueryClientProvider client={queryClient}>
			<SettingsContentInner {...props} />
		</QueryClientProvider>
	);
}
