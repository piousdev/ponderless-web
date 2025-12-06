/**
 * Subscription Action Dialogs
 *
 * Dialogs for cancel, extend, and resume actions
 */

import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
	CancelDialogProps,
	ExtendDialogProps,
	ResumeDialogProps,
} from "../../subscriptions.types";

export function CancelDialog({
	subscription,
	open,
	onOpenChange,
	onConfirm,
	isPending,
}: CancelDialogProps) {
	const [reason, setReason] = useState("");
	const [immediate, setImmediate] = useState(false);

	const handleSubmit = () => {
		if (reason.trim()) {
			onConfirm({ reason: reason.trim(), immediate });
		}
	};

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			setReason("");
			setImmediate(false);
		}
		onOpenChange(isOpen);
	};

	if (!subscription) return null;

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Cancel Subscription</DialogTitle>
					<DialogDescription>
						Cancel subscription for {subscription.userName} ({subscription.planName})
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4 py-4">
					<div className="space-y-2">
						<Label htmlFor="cancel-reason">Reason for cancellation</Label>
						<Textarea
							id="cancel-reason"
							placeholder="Enter the reason for cancellation..."
							value={reason}
							onChange={(e) => setReason(e.target.value)}
							rows={3}
						/>
					</div>

					<div className="flex items-center space-x-2">
						<Checkbox
							id="immediate"
							checked={immediate}
							onCheckedChange={(checked) => setImmediate(checked === true)}
						/>
						<Label htmlFor="immediate" className="text-sm">
							Cancel immediately (otherwise cancels at period end)
						</Label>
					</div>
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={() => handleOpenChange(false)}>
						Cancel
					</Button>
					<Button
						variant="destructive"
						onClick={handleSubmit}
						disabled={!reason.trim() || isPending}
					>
						{isPending ? "Cancelling..." : "Confirm Cancellation"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function ExtendDialog({
	subscription,
	open,
	onOpenChange,
	onConfirm,
	isPending,
}: ExtendDialogProps) {
	const [days, setDays] = useState("30");
	const [reason, setReason] = useState("");

	const handleSubmit = () => {
		const daysNum = Number.parseInt(days, 10);
		if (daysNum > 0 && daysNum <= 365 && reason.trim()) {
			onConfirm({ days: daysNum, reason: reason.trim() });
		}
	};

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			setDays("30");
			setReason("");
		}
		onOpenChange(isOpen);
	};

	if (!subscription) return null;

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Extend Subscription</DialogTitle>
					<DialogDescription>
						Extend subscription period for {subscription.userName} ({subscription.planName})
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4 py-4">
					<div className="space-y-2">
						<Label htmlFor="extend-days">Days to extend</Label>
						<Input
							id="extend-days"
							type="number"
							min="1"
							max="365"
							value={days}
							onChange={(e) => setDays(e.target.value)}
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="extend-reason">Reason for extension</Label>
						<Textarea
							id="extend-reason"
							placeholder="Enter the reason for extension..."
							value={reason}
							onChange={(e) => setReason(e.target.value)}
							rows={3}
						/>
					</div>
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={() => handleOpenChange(false)}>
						Cancel
					</Button>
					<Button
						onClick={handleSubmit}
						disabled={
							!reason.trim() ||
							!days ||
							Number.parseInt(days, 10) <= 0 ||
							Number.parseInt(days, 10) > 365 ||
							isPending
						}
					>
						{isPending ? "Extending..." : "Extend Subscription"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function ResumeDialog({
	subscription,
	open,
	onOpenChange,
	onConfirm,
	isPending,
}: ResumeDialogProps) {
	const [reason, setReason] = useState("");

	const handleSubmit = () => {
		if (reason.trim()) {
			onConfirm({ reason: reason.trim() });
		}
	};

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			setReason("");
		}
		onOpenChange(isOpen);
	};

	if (!subscription) return null;

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Resume Subscription</DialogTitle>
					<DialogDescription>
						Resume subscription for {subscription.userName} ({subscription.planName})
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4 py-4">
					<div className="space-y-2">
						<Label htmlFor="resume-reason">Reason for resuming</Label>
						<Textarea
							id="resume-reason"
							placeholder="Enter the reason for resuming..."
							value={reason}
							onChange={(e) => setReason(e.target.value)}
							rows={3}
						/>
					</div>
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={() => handleOpenChange(false)}>
						Cancel
					</Button>
					<Button onClick={handleSubmit} disabled={!reason.trim() || isPending}>
						{isPending ? "Resuming..." : "Resume Subscription"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
