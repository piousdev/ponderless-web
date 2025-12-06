/**
 * FeedbackContent - Main feedback dashboard page content
 *
 * Displays:
 * - Page header with title
 * - Stats cards (auto-refresh every 60s)
 * - Navigation cards to exercise and app feedback pages
 */

import { MessageCircle, ThumbsUp } from "lucide-react";
import { AdminPageHeader } from "@/components/features/admin";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QueryProvider } from "@/lib/query";
import { FeedbackStats } from "./components";
import type { FeedbackContentProps } from "./feedback.types";

/**
 * FeedbackContent - Main feedback page content with QueryProvider wrapper
 */
export function FeedbackContent({ user: _user }: FeedbackContentProps) {
	return (
		<QueryProvider>
			<FeedbackContentInner />
		</QueryProvider>
	);
}

function FeedbackContentInner() {
	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="User Feedback"
				description="View and respond to user feedback from exercises and app usage"
				testId="feedback-header"
			/>

			{/* Stats Overview */}
			<FeedbackStats />

			{/* Navigation Cards */}
			<div className="grid gap-6 md:grid-cols-2">
				<Card className="hover:shadow-md transition-shadow">
					<CardHeader>
						<div className="flex items-center gap-3">
							<div className="rounded-lg bg-primary/10 p-2">
								<ThumbsUp className="h-5 w-5 text-primary" />
							</div>
							<div>
								<CardTitle className="text-lg">Exercise Feedback</CardTitle>
								<CardDescription>Ratings and comments on exercises</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent>
						<p className="text-sm text-muted-foreground mb-4">
							Review user ratings and feedback on specific exercises to identify areas for
							improvement.
						</p>
						<Button asChild variant="outline" className="w-full">
							<a href="/admin/feedback/exercises">View Exercise Feedback</a>
						</Button>
					</CardContent>
				</Card>

				<Card className="hover:shadow-md transition-shadow">
					<CardHeader>
						<div className="flex items-center gap-3">
							<div className="rounded-lg bg-primary/10 p-2">
								<MessageCircle className="h-5 w-5 text-primary" />
							</div>
							<div>
								<CardTitle className="text-lg">App Feedback</CardTitle>
								<CardDescription>
									Bug reports, feature requests, and general feedback
								</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent>
						<p className="text-sm text-muted-foreground mb-4">
							Manage bug reports, feature requests, and general feedback from users about the
							application.
						</p>
						<Button asChild variant="outline" className="w-full">
							<a href="/admin/feedback/app">View App Feedback</a>
						</Button>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
