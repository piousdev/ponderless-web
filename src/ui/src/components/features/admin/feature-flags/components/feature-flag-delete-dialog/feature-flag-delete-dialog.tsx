/**
 * FeatureFlagDeleteDialog Component
 *
 * Confirmation dialog for deleting a feature flag
 */

import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FeatureFlagDeleteDialogProps } from "../../feature-flags.types";
import { useDeleteFeatureFlag } from "../../hooks";

export function FeatureFlagDeleteDialog({
	flag,
	open,
	onOpenChange,
	onSuccess,
}: FeatureFlagDeleteDialogProps) {
	const [confirmText, setConfirmText] = useState("");
	const deleteMutation = useDeleteFeatureFlag();

	const expectedText = flag?.key ?? "";
	const isConfirmed = confirmText === expectedText;

	const handleDelete = async () => {
		if (!flag || !isConfirmed) return;

		try {
			await deleteMutation.mutateAsync(flag.key);
			toast.success("Feature flag deleted", {
				description: `${flag.name} has been deleted successfully.`,
			});
			setConfirmText("");
			onSuccess?.();
		} catch (error) {
			toast.error("Failed to delete", {
				description:
					error instanceof Error ? error.message : "An error occurred. Please try again.",
			});
		}
	};

	const handleOpenChange = (newOpen: boolean) => {
		if (!newOpen) {
			setConfirmText("");
		}
		onOpenChange(newOpen);
	};

	return (
		<AlertDialog open={open} onOpenChange={handleOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<div className="flex items-center gap-3">
						<div className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive/10">
							<AlertTriangle className="h-5 w-5 text-destructive" />
						</div>
						<div>
							<AlertDialogTitle>Delete Feature Flag</AlertDialogTitle>
							<AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
						</div>
					</div>
				</AlertDialogHeader>

				<div className="space-y-4 py-4">
					<div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">
						<p className="text-sm text-muted-foreground">
							You are about to delete the feature flag{" "}
							<span className="font-mono font-medium text-foreground">{flag?.key}</span>. This will
							immediately affect any code that depends on this flag.
						</p>
					</div>

					<div className="space-y-2">
						<Label htmlFor="confirm-delete">
							Type <span className="font-mono font-medium">{expectedText}</span> to confirm
						</Label>
						<Input
							id="confirm-delete"
							value={confirmText}
							onChange={(e) => setConfirmText(e.target.value)}
							placeholder="Enter flag key to confirm"
							className="font-mono"
						/>
					</div>
				</div>

				<AlertDialogFooter>
					<AlertDialogCancel disabled={deleteMutation.isPending}>Cancel</AlertDialogCancel>
					<AlertDialogAction
						onClick={handleDelete}
						disabled={!isConfirmed || deleteMutation.isPending}
						className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
					>
						{deleteMutation.isPending ? "Deleting..." : "Delete Flag"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
