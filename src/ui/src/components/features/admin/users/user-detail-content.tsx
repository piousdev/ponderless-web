/**
 * UserDetailContent - User detail page content
 *
 * Displays comprehensive user information with profile, activity, sessions, and actions.
 */

import { ArrowLeft, Loader2 } from "lucide-react";
import { useState } from "react";
import { AdminPageHeader } from "@/components/features/admin";
import { Button } from "@/components/ui/button";
import { QueryProvider } from "@/lib/query";
import {
	BanUserDialog,
	RoleChangeDialog,
	UserActivity,
	UserEditDialog,
	UserProfile,
	UserSessions,
} from "./components";
import { useUnbanUser, useUser } from "./hooks";
import type { UserDetailProps } from "./users.types";

/**
 * Inner content that uses hooks (must be inside QueryProvider)
 */
function UserDetailInner({ userId, currentUserRole }: UserDetailProps) {
	const { data, isLoading, error, refetch } = useUser(userId);
	const unbanMutation = useUnbanUser();

	// Dialog states
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const [roleDialogOpen, setRoleDialogOpen] = useState(false);
	const [banDialogOpen, setBanDialogOpen] = useState(false);

	const user = data?.data;

	if (isLoading) {
		return (
			<div className="flex items-center justify-center py-20">
				<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
			</div>
		);
	}

	if (error || !user) {
		return (
			<div className="flex flex-col items-center justify-center py-20">
				<p className="text-destructive">Failed to load user</p>
				<Button variant="outline" className="mt-4" onClick={() => refetch()}>
					Retry
				</Button>
			</div>
		);
	}

	const handleUnban = () => {
		unbanMutation.mutate(userId, {
			onSuccess: () => refetch(),
		});
	};

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title={user.name ?? user.email}
				description={`User ID: ${user.id}`}
				breadcrumbs={[
					{ label: "Admin", href: "/admin" },
					{ label: "Users", href: "/admin/users" },
					{ label: user.name ?? user.email },
				]}
				actions={
					<Button variant="outline" size="sm" onClick={() => window.history.back()}>
						<ArrowLeft className="mr-2 h-4 w-4" />
						Back
					</Button>
				}
				testId="user-detail-header"
			/>

			{/* Main Content */}
			<div className="grid gap-6 lg:grid-cols-3">
				{/* Left Column - Profile */}
				<div className="lg:col-span-2">
					<UserProfile
						user={user}
						currentUserRole={currentUserRole}
						onEdit={() => setEditDialogOpen(true)}
						onRoleChange={() => setRoleDialogOpen(true)}
						onBan={() => setBanDialogOpen(true)}
						onUnban={handleUnban}
					/>
				</div>

				{/* Right Column - Sessions */}
				<div className="space-y-6">
					<UserSessions userId={userId} />
				</div>
			</div>

			{/* Activity Timeline */}
			<UserActivity userId={userId} />

			{/* Dialogs */}
			<UserEditDialog
				user={user}
				open={editDialogOpen}
				onOpenChange={setEditDialogOpen}
				onSuccess={() => refetch()}
			/>

			<RoleChangeDialog
				user={user}
				currentUserRole={currentUserRole}
				open={roleDialogOpen}
				onOpenChange={setRoleDialogOpen}
				onSuccess={() => refetch()}
			/>

			<BanUserDialog
				user={user}
				open={banDialogOpen}
				onOpenChange={setBanDialogOpen}
				onSuccess={() => refetch()}
			/>
		</div>
	);
}

/**
 * UserDetailContent component - Main page content for user detail
 */
export function UserDetailContent({ userId, currentUserRole }: UserDetailProps) {
	return (
		<QueryProvider>
			<UserDetailInner userId={userId} currentUserRole={currentUserRole} />
		</QueryProvider>
	);
}
