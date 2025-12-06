import { Fingerprint, FlaskConical, Timer, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WelcomeStepProps } from "./welcome-step.types";

const VALUE_PROPOSITIONS = [
	{
		icon: FlaskConical,
		title: "Science-backed exercises",
		description: "Build the complete thinking-to-decision pipeline",
	},
	{
		icon: Fingerprint,
		title: "Personalized learning",
		description: "Adaptive difficulty that grows with you",
	},
	{
		icon: Timer,
		title: "Quick daily sessions",
		description: "Just 2 minutes a day for lasting results",
	},
	{
		icon: TrendingUp,
		title: "Track your progress",
		description: "See your improvement over time",
	},
] as const;

/**
 * Welcome step - First step of onboarding
 *
 * Greets the user, shows value proposition, and invites them to continue.
 * This step is minimal and focuses on excitement rather than data collection.
 */
export function WelcomeStep({ userName, onNext, onSkip, isSubmitting }: WelcomeStepProps) {
	const displayName = userName?.split(" ")[0] || "there";

	return (
		<div className="flex flex-col items-center text-center space-y-8">
			{/* Greeting */}
			<div className="space-y-2">
				<h2 className="text-2xl font-semibold tracking-tight">
					Welcome{displayName !== "there" ? `, ${displayName}` : ""}!
				</h2>
				<p className="text-muted-foreground max-w-md">
					You're about to master the journey from thought to action. Let's set you up for success in
					just a few steps.
				</p>
			</div>

			{/* Value propositions */}
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
				{VALUE_PROPOSITIONS.map((item) => (
					<div
						key={item.title}
						className="flex items-start gap-3 p-4 rounded-lg bg-muted/50 text-left"
					>
						<div className="flex-shrink-0 p-2 rounded-md bg-primary/10 text-primary">
							<item.icon className="h-5 w-5" aria-hidden="true" />
						</div>
						<div className="space-y-1">
							<h3 className="font-medium text-sm">{item.title}</h3>
							<p className="text-xs text-muted-foreground">{item.description}</p>
						</div>
					</div>
				))}
			</div>

			{/* Actions */}
			<div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm pt-4">
				<Button onClick={() => onNext()} disabled={isSubmitting} className="flex-1" size="lg">
					{isSubmitting ? "Setting up..." : "Let's get started"}
				</Button>
				<Button
					onClick={onSkip}
					variant="ghost"
					disabled={isSubmitting}
					className="text-muted-foreground"
				>
					Skip for now
				</Button>
			</div>
		</div>
	);
}
