/**
 * BanUserDialog Component
 *
 * Dialog for banning users with confirmation flow for permanent bans.
 */

import { AlertTriangle, Ban, Loader2 } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useBanUser, useConfirmBanUser } from "../../hooks";
import type { BanUserDialogProps } from "./dialogs.types";

/**
 * Dialog for banning a user
 */
export function BanUserDialog({ user, open, onOpenChange, onSuccess }: BanUserDialogProps) {
	const [reason, setReason] = useState("");
	const [permanent, setPermanent] = useState(false);
	const [confirmationToken, setConfirmationToken] = useState<string | null>(null);

	const banMutation = useBanUser();
	const confirmBanMutation = useConfirmBanUser();

	const isPending = banMutation.isPending || confirmBanMutation.isPending;

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!reason.trim()) return;

		// If we have a confirmation token, this is the second step
		if (confirmationToken) {
			confirmBanMutation.mutate(
				{
					userId: user.id,
					data: { reason: reason.trim(), permanent, confirmationToken },
				},
				{
					onSuccess: () => {
						onOpenChange(false);
						resetState();
						onSuccess?.();
					},
				}
			);
			return;
		}

		// First step - initiate ban
		banMutation.mutate(
			{
				userId: user.id,
				data: { reason: reason.trim(), permanent },
			},
			{
				onSuccess: (response) => {
					if (response.requiresConfirmation && response.confirmationToken) {
						// Permanent ban requires confirmation
						setConfirmationToken(response.confirmationToken);
					} else {
						// Non-permanent ban completed
						onOpenChange(false);
						resetState();
						onSuccess?.();
					}
				},
			}
		);
	};

	const resetState = () => {
		setReason("");
		setPermanent(false);
		setConfirmationToken(null);
	};

	const handleOpenChange = (newOpen: boolean) => {
		if (!newOpen) {
			resetState();
		}
		onOpenChange(newOpen);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="sm:max-w-[425px]">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-destructive">
						<Ban className="h-5 w-5" />
						{confirmationToken ? "Confirm Permanent Ban" : "Ban User"}
					</DialogTitle>
					<DialogDescription>
						{confirmationToken
							? "Are you sure you want to permanently ban this user? This action cannot be easily undone."
							: `Ban ${user.name ?? user.email} from the platform.`}
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit}>
					<div className="grid gap-4 py-4">
						{confirmationToken ? (
							<Alert variant="destructive">
								<AlertTriangle className="h-4 w-4" />
								<AlertDescription>
									<strong>Warning:</strong> You are about to permanently ban this user. They will
									not be able to access their account or create new accounts with the same email.
								</AlertDescription>
							</Alert>
						) : (
							<>
								<div className="grid gap-2">
									<Label htmlFor="reason">Reason (required)</Label>
									<Textarea
										id="reason"
										value={reason}
										onChange={(e) => setReason(e.target.value)}
										placeholder="Explain the reason for banning this user..."
										rows={3}
										required
									/>
									<p className="text-xs text-muted-foreground">
										This will be visible to the user and recorded in audit logs.
									</p>
								</div>

								<div className="flex items-start gap-2">
									<Checkbox
										id="permanent"
										checked={permanent}
										onCheckedChange={(checked) => setPermanent(checked === true)}
									/>
									<div className="grid gap-1">
										<Label htmlFor="permanent" className="font-normal">
											Permanent ban
										</Label>
										<p className="text-xs text-muted-foreground">
											{permanent
												? "User will be permanently banned. Requires confirmation."
												: "Temporary ban that can be lifted later."}
										</p>
									</div>
								</div>

								{permanent && (
									<Alert variant="destructive">
										<AlertTriangle className="h-4 w-4" />
										<AlertDescription>
											Permanent bans require confirmation and will be logged for compliance.
										</AlertDescription>
									</Alert>
								)}
							</>
						)}
					</div>

					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
							Cancel
						</Button>
						<Button
							type="submit"
							variant="destructive"
							disabled={isPending || (!confirmationToken && !reason.trim())}
						>
							{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
							{confirmationToken ? "Confirm Permanent Ban" : permanent ? "Continue" : "Ban User"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
