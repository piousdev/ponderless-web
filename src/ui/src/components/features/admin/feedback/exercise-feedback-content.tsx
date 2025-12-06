/**
 * ExerciseFeedbackContent - Exercise feedback list page content
 */

import { AdminPageHeader } from "@/components/features/admin";
import { QueryProvider } from "@/lib/query";
import { FeedbackList } from "./components";
import type { FeedbackContentProps } from "./feedback.types";

/**
 * ExerciseFeedbackContent - Main exercise feedback page content with QueryProvider wrapper
 */
export function ExerciseFeedbackContent({ user: _user }: FeedbackContentProps) {
	return (
		<QueryProvider>
			<ExerciseFeedbackContentInner />
		</QueryProvider>
	);
}

function ExerciseFeedbackContentInner() {
	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Exercise Feedback"
				description="View and manage user feedback on exercises"
				breadcrumbs={[
					{ label: "Feedback", href: "/admin/feedback" },
					{ label: "Exercise Feedback" },
				]}
				testId="exercise-feedback-header"
			/>

			<FeedbackList type="exercise" />
		</div>
	);
}
