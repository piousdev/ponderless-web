/**
 * AITemplatesContent Component
 *
 * Main content component for the AI Templates admin page
 */

import { AdminPageHeader } from "@/components/features/admin";
import { QueryProvider } from "@/lib/query";
import type { AITemplatesContentProps } from "./ai-templates.types";
import { AITemplatesList } from "./components";

/**
 * AITemplatesContent - Main content with QueryProvider wrapper
 */
export function AITemplatesContent({ user: _user }: AITemplatesContentProps) {
	return (
		<QueryProvider>
			<AITemplatesContentInner />
		</QueryProvider>
	);
}

function AITemplatesContentInner() {
	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="AI Templates"
				description="Create and manage AI prompt templates for exercise evaluation"
				testId="ai-templates-header"
			/>

			<AITemplatesList />
		</div>
	);
}
