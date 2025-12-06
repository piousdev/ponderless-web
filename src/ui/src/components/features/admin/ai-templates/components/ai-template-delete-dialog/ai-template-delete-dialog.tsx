/**
 * AITemplateDeleteDialog Component
 *
 * Two-step confirmation dialog for deleting AI templates
 */

import { AlertTriangle, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { AITemplateDeleteDialogProps, ConfirmationRequest } from "../../ai-templates.types";
import { useDeleteAITemplate, useRequestDeleteConfirmation } from "../../hooks";

type DialogState = "initial" | "confirming" | "deleting";

export function AITemplateDeleteDialog({
	template,
	open,
	onOpenChange,
	onSuccess,
}: AITemplateDeleteDialogProps) {
	const [state, setState] = useState<DialogState>("initial");
	const [confirmation, setConfirmation] = useState<ConfirmationRequest | null>(null);

	const requestConfirmation = useRequestDeleteConfirmation();
	const deleteTemplate = useDeleteAITemplate();

	// Reset state when dialog closes
	useEffect(() => {
		if (!open) {
			setState("initial");
			setConfirmation(null);
		}
	}, [open]);

	// Step 1: Request confirmation token
	const handleRequestConfirmation = useCallback(() => {
		if (!template) return;

		setState("confirming");
		requestConfirmation.mutate(template.id, {
			onSuccess: (response) => {
				// The API returns 202 with confirmation object
				if ("confirmation" in response) {
					setConfirmation(response.confirmation);
				}
			},
			onError: () => {
				setState("initial");
			},
		});
	}, [template, requestConfirmation]);

	// Step 2: Confirm deletion with token
	const handleConfirmDelete = useCallback(() => {
		if (!template || !confirmation) return;

		setState("deleting");
		deleteTemplate.mutate(
			{
				templateId: template.id,
				confirmationToken: confirmation.token,
			},
			{
				onSuccess: () => {
					onOpenChange(false);
					onSuccess?.();
				},
				onError: () => {
					setState("initial");
					setConfirmation(null);
				},
			}
		);
	}, [template, confirmation, deleteTemplate, onOpenChange, onSuccess]);

	const isPending = requestConfirmation.isPending || deleteTemplate.isPending;

	if (!template) return null;

	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle className="flex items-center gap-2">
						<AlertTriangle className="h-5 w-5 text-destructive" />
						Delete AI Template
					</AlertDialogTitle>
					<AlertDialogDescription asChild>
						<div className="space-y-4">
							{state === "initial" && (
								<>
									<p>
										Are you sure you want to delete the template{" "}
										<span className="font-semibold">"{template.name}"</span>?
									</p>
									{template.usageCount > 0 && (
										<div className="rounded-md bg-amber-50 p-3 text-amber-800 dark:bg-amber-950 dark:text-amber-200">
											<p className="text-sm">
												<strong>Warning:</strong> This template is used by{" "}
												<strong>{template.usageCount}</strong> exercise
												{template.usageCount !== 1 ? "s" : ""}. These exercises will fall back to
												the default template.
											</p>
										</div>
									)}
									<p className="text-sm">This action cannot be undone.</p>
								</>
							)}

							{(state === "confirming" || state === "deleting") && confirmation && (
								<>
									<p>
										<strong>Confirm deletion</strong> of template{" "}
										<span className="font-semibold">"{template.name}"</span>?
									</p>
									{confirmation.impact.warning && (
										<div className="rounded-md bg-amber-50 p-3 text-amber-800 dark:bg-amber-950 dark:text-amber-200">
											<p className="text-sm">{confirmation.impact.warning}</p>
										</div>
									)}
									<p className="text-sm text-muted-foreground">
										Click "Delete Template" to permanently remove this template.
									</p>
								</>
							)}
						</div>
					</AlertDialogDescription>
				</AlertDialogHeader>

				<AlertDialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
						Cancel
					</Button>

					{state === "initial" && (
						<Button variant="destructive" onClick={handleRequestConfirmation} disabled={isPending}>
							{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
							Continue
						</Button>
					)}

					{(state === "confirming" || state === "deleting") && confirmation && (
						<Button variant="destructive" onClick={handleConfirmDelete} disabled={isPending}>
							{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
							Delete Template
						</Button>
					)}
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
