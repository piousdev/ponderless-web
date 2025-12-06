/**
 * UserSessions Component
 *
 * Displays and manages user's active sessions.
 */

import { Globe, Laptop, Monitor, Smartphone, Trash2, XCircle } from "lucide-react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTerminateSession, useUserSessions } from "../../hooks";
import type { UserSession } from "../../users.types";
import type { UserSessionsProps } from "./user-sessions.types";

/**
 * Parse user agent to get device type
 */
function getDeviceType(userAgent: string): "desktop" | "mobile" | "tablet" {
	const ua = userAgent.toLowerCase();
	if (ua.includes("mobile") || ua.includes("android") || ua.includes("iphone")) {
		return "mobile";
	}
	if (ua.includes("tablet") || ua.includes("ipad")) {
		return "tablet";
	}
	return "desktop";
}

/**
 * Get device icon based on user agent
 */
function getDeviceIcon(userAgent: string) {
	const device = getDeviceType(userAgent);
	switch (device) {
		case "mobile":
			return Smartphone;
		case "tablet":
			return Laptop;
		default:
			return Monitor;
	}
}

/**
 * Parse browser from user agent
 */
function getBrowser(userAgent: string): string {
	if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) return "Chrome";
	if (userAgent.includes("Firefox")) return "Firefox";
	if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) return "Safari";
	if (userAgent.includes("Edg")) return "Edge";
	if (userAgent.includes("Opera") || userAgent.includes("OPR")) return "Opera";
	return "Unknown";
}

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
	return new Date(dateString).toLocaleString("en-US", {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
}

/**
 * Check if session is expired
 */
function isExpired(expiresAt: string): boolean {
	return new Date(expiresAt) < new Date();
}

/**
 * Single session item
 */
function SessionItem({
	session,
	userId,
}: {
	readonly session: UserSession;
	readonly userId: string;
}) {
	const terminateMutation = useTerminateSession();
	const DeviceIcon = getDeviceIcon(session.userAgent);
	const browser = getBrowser(session.userAgent);
	const expired = isExpired(session.expiresAt);

	return (
		<div className="flex items-center justify-between rounded-lg border p-4">
			<div className="flex items-center gap-4">
				<div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
					<DeviceIcon className="h-5 w-5 text-muted-foreground" />
				</div>
				<div>
					<p className="font-medium">{browser}</p>
					<div className="flex items-center gap-2 text-xs text-muted-foreground">
						<Globe className="h-3 w-3" />
						<span>{session.ipAddress || "Unknown IP"}</span>
						<span>•</span>
						<span>Created {formatDate(session.createdAt)}</span>
					</div>
					{expired && <span className="text-xs text-destructive">Expired</span>}
				</div>
			</div>
			<AlertDialog>
				<AlertDialogTrigger asChild>
					<Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
						<Trash2 className="h-4 w-4" />
						<span className="sr-only">Terminate session</span>
					</Button>
				</AlertDialogTrigger>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Terminate Session?</AlertDialogTitle>
						<AlertDialogDescription>
							This will immediately log the user out of this device. They will need to sign in
							again.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => terminateMutation.mutate({ userId, sessionId: session.id })}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							Terminate
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

/**
 * Loading skeleton
 */
function SessionsSkeleton() {
	return (
		<div className="space-y-3">
			{Array.from({ length: 3 }).map((_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: Static skeleton
				<div key={i} className="flex items-center justify-between rounded-lg border p-4">
					<div className="flex items-center gap-4">
						<Skeleton className="h-10 w-10 rounded-full" />
						<div className="space-y-2">
							<Skeleton className="h-4 w-24" />
							<Skeleton className="h-3 w-40" />
						</div>
					</div>
					<Skeleton className="h-8 w-8" />
				</div>
			))}
		</div>
	);
}

/**
 * UserSessions displays and manages user's active sessions
 */
export function UserSessions({ userId }: UserSessionsProps) {
	const { data, isLoading } = useUserSessions(userId);

	const sessions = data?.data ?? [];

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Monitor className="h-5 w-5" />
					Active Sessions
				</CardTitle>
				<CardDescription>Manage user's logged in devices</CardDescription>
			</CardHeader>
			<CardContent>
				{isLoading ? (
					<SessionsSkeleton />
				) : sessions.length === 0 ? (
					<div className="flex flex-col items-center justify-center py-8 text-center">
						<XCircle className="h-12 w-12 text-muted-foreground/50" />
						<p className="mt-2 text-sm text-muted-foreground">No active sessions</p>
					</div>
				) : (
					<div className="space-y-3">
						{sessions.map((session) => (
							<SessionItem key={session.id} session={session} userId={userId} />
						))}
					</div>
				)}
			</CardContent>
		</Card>
	);
}
