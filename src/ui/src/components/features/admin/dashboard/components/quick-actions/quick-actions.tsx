import { BookOpen, MessageSquare, Plus, Settings, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Quick action button configuration
 */
interface QuickAction {
	readonly label: string;
	readonly icon: typeof Plus;
	readonly href: string;
	readonly variant?: "default" | "outline" | "secondary";
}

const QUICK_ACTIONS: readonly QuickAction[] = [
	{
		label: "Add Exercise",
		icon: Plus,
		href: "/admin/exercises/new",
		variant: "default",
	},
	{
		label: "Manage Users",
		icon: Users,
		href: "/admin/users",
		variant: "outline",
	},
	{
		label: "View Feedback",
		icon: MessageSquare,
		href: "/admin/feedback",
		variant: "outline",
	},
	{
		label: "Content Library",
		icon: BookOpen,
		href: "/admin/exercises",
		variant: "outline",
	},
	{
		label: "Settings",
		icon: Settings,
		href: "/admin/settings",
		variant: "outline",
	},
] as const;

/**
 * QuickActions - Displays shortcuts to common admin actions
 *
 * Provides quick navigation to:
 * - Create new exercise
 * - User management
 * - Feedback review
 * - Content library
 * - Settings
 */
export function QuickActions() {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Quick Actions</CardTitle>
			</CardHeader>
			<CardContent>
				<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
					{QUICK_ACTIONS.map((action) => {
						const Icon = action.icon;
						return (
							<Button
								key={action.href}
								variant={action.variant}
								className="h-auto flex-col gap-2 py-4"
								asChild
							>
								<a href={action.href}>
									<Icon className="h-5 w-5" />
									<span className="text-xs">{action.label}</span>
								</a>
							</Button>
						);
					})}
				</div>
			</CardContent>
		</Card>
	);
}
