/**
 * UserProfile Component
 *
 * Displays detailed user information including stats, subscription, and actions.
 */

import {
	Ban,
	Calendar,
	CreditCard,
	Edit,
	Flame,
	Mail,
	MailCheck,
	Shield,
	Target,
	Trophy,
	UserCheck,
	UserX,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { UserRole } from "../../users.types";
import type { UserProfileProps } from "./user-profile.types";

/**
 * Role badge configuration
 */
const roleBadgeVariants: Record<
	UserRole,
	{ label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
	super_admin: { label: "Super Admin", variant: "destructive" },
	admin: { label: "Admin", variant: "default" },
	moderator: { label: "Moderator", variant: "secondary" },
	premium: { label: "Premium", variant: "outline" },
	user: { label: "User", variant: "outline" },
};

/**
 * Check if current user can modify target user's role
 */
function canModifyRole(currentRole: UserRole, targetRole: UserRole): boolean {
	const roleHierarchy: Record<UserRole, number> = {
		super_admin: 5,
		admin: 4,
		moderator: 3,
		premium: 2,
		user: 1,
	};
	return roleHierarchy[currentRole] > roleHierarchy[targetRole];
}

/**
 * Format date for display
 */
function formatDate(dateString: string | null): string {
	if (!dateString) return "Never";
	return new Date(dateString).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

/**
 * UserProfile displays comprehensive user information
 */
export function UserProfile({
	user,
	currentUserRole,
	onEdit,
	onRoleChange,
	onBan,
	onUnban,
}: UserProfileProps) {
	const roleConfig = roleBadgeVariants[user.role];
	const canModify = canModifyRole(currentUserRole, user.role);

	return (
		<div className="space-y-6">
			{/* Main Profile Card */}
			<Card>
				<CardHeader className="pb-4">
					<div className="flex items-start justify-between">
						<div className="flex items-center gap-4">
							<Avatar className="h-16 w-16">
								<AvatarImage src={user.image ?? undefined} alt={user.name ?? user.email} />
								<AvatarFallback className="text-lg">
									{(user.name ?? user.email).slice(0, 2).toUpperCase()}
								</AvatarFallback>
							</Avatar>
							<div>
								<CardTitle className="text-xl">{user.name ?? "No name"}</CardTitle>
								<CardDescription className="flex items-center gap-2">
									<Mail className="h-4 w-4" />
									{user.email}
									{user.emailVerified ? (
										<MailCheck className="h-4 w-4 text-green-500" />
									) : (
										<span className="text-xs text-amber-500">(unverified)</span>
									)}
								</CardDescription>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<Badge variant={roleConfig.variant}>{roleConfig.label}</Badge>
							{user.banned && (
								<Badge variant="destructive" className="gap-1">
									<Ban className="h-3 w-3" />
									Banned
								</Badge>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{/* Action Buttons */}
					<div className="flex flex-wrap gap-2">
						{onEdit && canModify && (
							<Button variant="outline" size="sm" onClick={onEdit}>
								<Edit className="mr-2 h-4 w-4" />
								Edit Profile
							</Button>
						)}
						{onRoleChange && canModify && (
							<Button variant="outline" size="sm" onClick={onRoleChange}>
								<Shield className="mr-2 h-4 w-4" />
								Change Role
							</Button>
						)}
						{user.banned
							? onUnban &&
								canModify && (
									<Button variant="outline" size="sm" onClick={onUnban}>
										<UserCheck className="mr-2 h-4 w-4" />
										Unban User
									</Button>
								)
							: onBan &&
								canModify && (
									<Button variant="destructive" size="sm" onClick={onBan}>
										<UserX className="mr-2 h-4 w-4" />
										Ban User
									</Button>
								)}
					</div>

					{/* Ban Info */}
					{user.banned && user.banReason && (
						<div className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
							<p className="text-sm font-medium text-destructive">Ban Reason:</p>
							<p className="text-sm text-muted-foreground">{user.banReason}</p>
							{user.banExpires && (
								<p className="mt-2 text-xs text-muted-foreground">
									Expires: {formatDate(user.banExpires)}
								</p>
							)}
						</div>
					)}

					<Separator className="my-4" />

					{/* Account Info */}
					<div className="grid gap-4 md:grid-cols-2">
						<div className="flex items-center gap-2 text-sm">
							<Calendar className="h-4 w-4 text-muted-foreground" />
							<span className="text-muted-foreground">Joined:</span>
							<span>{formatDate(user.createdAt)}</span>
						</div>
						<div className="flex items-center gap-2 text-sm">
							<Shield className="h-4 w-4 text-muted-foreground" />
							<span className="text-muted-foreground">2FA:</span>
							<span>{user.twoFactorEnabled ? "Enabled" : "Disabled"}</span>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Stats Grid */}
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				{/* Exercises */}
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm font-medium">
							<Target className="h-4 w-4 text-muted-foreground" />
							Exercises
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{user.stats.completedAttempts}</div>
						<p className="text-xs text-muted-foreground">of {user.stats.totalAttempts} attempted</p>
					</CardContent>
				</Card>

				{/* Points */}
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm font-medium">
							<Trophy className="h-4 w-4 text-muted-foreground" />
							Total Points
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{user.stats.totalPointsEarned}</div>
						<p className="text-xs text-muted-foreground">
							{user.stats.averageScore !== null
								? `${Math.round(user.stats.averageScore)}% avg score`
								: "No scores yet"}
						</p>
					</CardContent>
				</Card>

				{/* Streak */}
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm font-medium">
							<Flame className="h-4 w-4 text-muted-foreground" />
							Current Streak
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{user.streak?.currentStreak ?? 0}</div>
						<p className="text-xs text-muted-foreground">
							Best: {user.streak?.longestStreak ?? 0} days
						</p>
					</CardContent>
				</Card>

				{/* Subscription */}
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="flex items-center gap-2 text-sm font-medium">
							<CreditCard className="h-4 w-4 text-muted-foreground" />
							Subscription
						</CardTitle>
					</CardHeader>
					<CardContent>
						{user.subscription ? (
							<>
								<Badge
									variant={user.subscription.status === "active" ? "default" : "secondary"}
									className="mb-1"
								>
									{user.subscription.status}
								</Badge>
								<p className="text-xs text-muted-foreground">
									Renews: {formatDate(user.subscription.currentPeriodEnd)}
								</p>
							</>
						) : (
							<>
								<div className="text-2xl font-bold">Free</div>
								<p className="text-xs text-muted-foreground">No active subscription</p>
							</>
						)}
					</CardContent>
				</Card>
			</div>

			{/* Last Activity */}
			{user.stats.lastActivityAt && (
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Last Activity</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="text-sm text-muted-foreground">{formatDate(user.stats.lastActivityAt)}</p>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
