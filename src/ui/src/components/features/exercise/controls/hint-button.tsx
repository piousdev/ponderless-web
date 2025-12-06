import { ChevronDown, ChevronUp, Lightbulb } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type { HintButtonProps } from "./controls.types";

/**
 * Hint button and display component.
 * Shows available hints progressively as user requests them.
 */
export function HintButton({
	hints,
	hintsUsed,
	onUseHint,
	disabled = false,
	className,
}: HintButtonProps) {
	const [isOpen, setIsOpen] = useState(false);

	// Get revealed hints
	const revealedHints = hints.slice(0, hintsUsed);
	const hasMoreHints = hintsUsed < hints.length;
	const totalHints = hints.length;

	// Don't render if no hints available
	if (totalHints === 0) {
		return null;
	}

	return (
		<Collapsible open={isOpen} onOpenChange={setIsOpen} className={className}>
			<div className="flex items-center gap-2">
				<CollapsibleTrigger asChild>
					<Button
						type="button"
						variant="outline"
						size="sm"
						className={cn(
							"text-muted-foreground",
							hintsUsed > 0 && "border-yellow-500/50 text-yellow-600 dark:text-yellow-400"
						)}
					>
						<Lightbulb className="mr-1 h-4 w-4" />
						Hints ({hintsUsed}/{totalHints})
						{isOpen ? (
							<ChevronUp className="ml-1 h-4 w-4" />
						) : (
							<ChevronDown className="ml-1 h-4 w-4" />
						)}
					</Button>
				</CollapsibleTrigger>

				{/* Get next hint button */}
				{hasMoreHints && !disabled && (
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={onUseHint}
						className="text-yellow-600 hover:text-yellow-700 dark:text-yellow-400"
					>
						<Lightbulb className="mr-1 h-4 w-4" />
						Get hint
					</Button>
				)}
			</div>

			<CollapsibleContent className="mt-3">
				{revealedHints.length > 0 ? (
					<div className="space-y-2">
						{revealedHints.map((hint, index) => (
							<div
								key={hint.slice(0, 50)}
								className="flex items-start gap-2 rounded-lg border border-yellow-200 bg-yellow-50 p-3 dark:border-yellow-800 dark:bg-yellow-950/30"
							>
								<span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yellow-500 text-xs font-medium text-white">
									{index + 1}
								</span>
								<p className="text-sm text-yellow-800 dark:text-yellow-200">{hint}</p>
							</div>
						))}

						{hasMoreHints && (
							<p className="text-xs text-muted-foreground">
								{totalHints - hintsUsed} more hint{totalHints - hintsUsed !== 1 ? "s" : ""}{" "}
								available
							</p>
						)}
					</div>
				) : (
					<p className="text-sm text-muted-foreground">
						Click "Get hint" to reveal a hint. Using hints may affect your score.
					</p>
				)}
			</CollapsibleContent>
		</Collapsible>
	);
}
