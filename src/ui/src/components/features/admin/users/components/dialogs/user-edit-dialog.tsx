/**
 * UserEditDialog Component
 *
 * Dialog for editing user profile information.
 */

import { Loader2 } from "lucide-react";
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
import { useUpdateUser } from "../../hooks";
import type { UserEditDialogProps } from "./dialogs.types";

/**
 * Dialog for editing user profile data
 */
export function UserEditDialog({ user, open, onOpenChange, onSuccess }: UserEditDialogProps) {
	const [name, setName] = useState(user.name ?? "");
	const [email, setEmail] = useState(user.email);
	const [emailVerified, setEmailVerified] = useState(user.emailVerified);

	const updateMutation = useUpdateUser();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		const data: { name?: string; email?: string; emailVerified?: boolean } = {};

		if (name !== (user.name ?? "")) data.name = name;
		if (email !== user.email) data.email = email;
		if (emailVerified !== user.emailVerified) data.emailVerified = emailVerified;

		if (Object.keys(data).length === 0) {
			onOpenChange(false);
			return;
		}

		updateMutation.mutate(
			{ userId: user.id, data },
			{
				onSuccess: () => {
					onOpenChange(false);
					onSuccess?.();
				},
			}
		);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-[425px]">
				<DialogHeader>
					<DialogTitle>Edit User Profile</DialogTitle>
					<DialogDescription>
						Update user's profile information. Changes will be logged.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit}>
					<div className="grid gap-4 py-4">
						<div className="grid gap-2">
							<Label htmlFor="name">Name</Label>
							<Input
								id="name"
								value={name}
								onChange={(e) => setName(e.target.value)}
								placeholder="Enter name"
							/>
						</div>
						<div className="grid gap-2">
							<Label htmlFor="email">Email</Label>
							<Input
								id="email"
								type="email"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								placeholder="Enter email"
								required
							/>
						</div>
						<div className="flex items-center gap-2">
							<Checkbox
								id="emailVerified"
								checked={emailVerified}
								onCheckedChange={(checked) => setEmailVerified(checked === true)}
							/>
							<Label htmlFor="emailVerified" className="font-normal">
								Email verified
							</Label>
						</div>
					</div>
					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button type="submit" disabled={updateMutation.isPending}>
							{updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
							Save Changes
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
