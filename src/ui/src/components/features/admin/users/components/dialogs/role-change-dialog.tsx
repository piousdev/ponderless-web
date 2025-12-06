/**
 * RoleChangeDialog Component
 *
 * Dialog for changing user roles with reason logging.
 */

import { AlertTriangle, Loader2 } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useChangeUserRole } from "../../hooks";
import type { UserRole } from "../../users.types";
import type { RoleChangeDialogProps } from "./dialogs.types";

/**
 * Role options with descriptions
 */
const roleOptions: readonly {
	value: UserRole;
	label: string;
	description: string;
}[] = [
	{ value: "super_admin", label: "Super Admin", description: "Full system access" },
	{ value: "admin", label: "Admin", description: "User and content management" },
	{ value: "moderator", label: "Moderator", description: "Content moderation only" },
	{ value: "premium", label: "Premium", description: "Paid subscriber" },
	{ value: "user", label: "User", description: "Standard user" },
];

/**
 * Role hierarchy for permission checks
 */
const roleHierarchy: Record<UserRole, number> = {
	super_admin: 5,
	admin: 4,
	moderator: 3,
	premium: 2,
	user: 1,
};

/**
 * Dialog for changing user role
 */
export function RoleChangeDialog({
	user,
	currentUserRole,
	open,
	onOpenChange,
	onSuccess,
}: RoleChangeDialogProps) {
	const [role, setRole] = useState<UserRole>(user.role);
	const [reason, setReason] = useState("");

	const changeRoleMutation = useChangeUserRole();

	const canAssignRole = (targetRole: UserRole): boolean => {
		// Can only assign roles lower than your own
		return roleHierarchy[currentUserRole] > roleHierarchy[targetRole];
	};

	const isEscalation = roleHierarchy[role] > roleHierarchy[user.role];
	const isDowngrade = roleHierarchy[role] < roleHierarchy[user.role];

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (role === user.role) {
			onOpenChange(false);
			return;
		}

		if (!reason.trim()) {
			return;
		}

		changeRoleMutation.mutate(
			{
				userId: user.id,
				data: { role, reason: reason.trim() },
			},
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
					<DialogTitle>Change User Role</DialogTitle>
					<DialogDescription>
						Change role for {user.name ?? user.email}. This action will be logged.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit}>
					<div className="grid gap-4 py-4">
						<div className="grid gap-2">
							<Label>Current Role</Label>
							<p className="text-sm font-medium">
								{roleOptions.find((r) => r.value === user.role)?.label}
							</p>
						</div>

						<div className="grid gap-2">
							<Label htmlFor="role">New Role</Label>
							<Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
								<SelectTrigger>
									<SelectValue placeholder="Select role" />
								</SelectTrigger>
								<SelectContent>
									{roleOptions.map((option) => (
										<SelectItem
											key={option.value}
											value={option.value}
											disabled={!canAssignRole(option.value)}
										>
											<div className="flex flex-col">
												<span>{option.label}</span>
												<span className="text-xs text-muted-foreground">{option.description}</span>
											</div>
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{isEscalation && (
							<Alert variant="destructive">
								<AlertTriangle className="h-4 w-4" />
								<AlertDescription>
									This will grant elevated privileges. Ensure this is intentional.
								</AlertDescription>
							</Alert>
						)}

						{isDowngrade && (
							<Alert>
								<AlertTriangle className="h-4 w-4" />
								<AlertDescription>
									This will reduce user privileges. They may lose access to certain features.
								</AlertDescription>
							</Alert>
						)}

						<div className="grid gap-2">
							<Label htmlFor="reason">Reason (required)</Label>
							<Textarea
								id="reason"
								value={reason}
								onChange={(e) => setReason(e.target.value)}
								placeholder="Explain why this role change is being made..."
								rows={3}
								required
							/>
							<p className="text-xs text-muted-foreground">
								This will be recorded in the audit log.
							</p>
						</div>
					</div>
					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button
							type="submit"
							disabled={
								changeRoleMutation.isPending ||
								role === user.role ||
								!reason.trim() ||
								!canAssignRole(role)
							}
						>
							{changeRoleMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
							Change Role
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
