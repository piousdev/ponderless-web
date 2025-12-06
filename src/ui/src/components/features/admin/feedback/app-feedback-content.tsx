/**
 * AppFeedbackContent - App feedback list page content
 */

import { AdminPageHeader } from "@/components/features/admin";
import { QueryProvider } from "@/lib/query";
import { FeedbackList } from "./components";
import type { FeedbackContentProps } from "./feedback.types";

/**
 * AppFeedbackContent - Main app feedback page content with QueryProvider wrapper
 */
export function AppFeedbackContent({ user: _user }: FeedbackContentProps) {
	return (
		<QueryProvider>
			<AppFeedbackContentInner />
		</QueryProvider>
	);
}

function AppFeedbackContentInner() {
	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="App Feedback"
				description="Manage bug reports, feature requests, and general feedback"
				breadcrumbs={[{ label: "Feedback", href: "/admin/feedback" }, { label: "App Feedback" }]}
				testId="app-feedback-header"
			/>

			<FeedbackList type="app" />
		</div>
	);
}
