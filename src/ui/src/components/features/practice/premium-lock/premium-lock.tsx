import { Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PremiumLockProps } from "./premium-lock.types";

/**
 * Premium lock component displayed when a feature requires subscription.
 * Shows a locked state with upgrade CTA.
 */
export function PremiumLock({
	title = "Premium Feature",
	description = "Upgrade to unlock this feature and get the most out of your practice.",
	className,
}: PremiumLockProps) {
	return (
		<Card className={cn("border-dashed", className)}>
			<CardHeader className="text-center">
				<div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
					<Crown className="h-6 w-6 text-primary" />
				</div>
				<CardTitle className="text-lg">{title}</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			<CardContent className="flex justify-center">
				<Button asChild>
					<a href="/settings/subscription">
						<Sparkles className="mr-2 h-4 w-4" />
						Upgrade to Premium
					</a>
				</Button>
			</CardContent>
		</Card>
	);
}
