"use client";

import { formatDistanceToNow } from "date-fns";
import { Chrome, Globe, Laptop, Loader2, LogOut, Monitor, Smartphone } from "lucide-react";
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
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile, useRevokeAllSessions, useRevokeSession, useSessions } from "@/hooks";
import { QueryProvider } from "@/lib/query";
import { cn } from "@/lib/utils";
import type { SessionItemProps, SessionsListProps } from "./sessions-list.types";

/**
 * Get device icon based on OS
 */
function getDeviceIcon(os: string) {
	const osLower = os.toLowerCase();
	if (osLower.includes("ios") || osLower.includes("android")) {
		return Smartphone;
	}
	if (osLower.includes("mac")) {
		return Laptop;
	}
	return Monitor;
}

/**
 * Get browser icon
 */
function getBrowserIcon(browser: string) {
	const browserLower = browser.toLowerCase();
	if (browserLower.includes("chrome")) {
		return Chrome;
	}
	return Globe;
}

/**
 * Skeleton loader for session item - matches SessionItem layout
 */
function SessionItemSkeleton() {
	return (
		<div className="flex items-center justify-between gap-4 py-4">
			<div className="flex items-center gap-3">
				<Skeleton className="h-9 w-9 rounded-lg shrink-0" />
				<div className="space-y-2">
					<Skeleton className="h-4 w-28" />
					<Skeleton className="h-3 w-40" />
				</div>
			</div>
		</div>
	);
}

/**
 * Individual session item component
 */
function SessionItem({ session, isRevoking, onRevoke }: SessionItemProps) {
	const DeviceIcon = getDeviceIcon(session.os);
	const BrowserIcon = getBrowserIcon(session.browser);
	const lastActiveText = session.isCurrent
		? "Active now"
		: formatDistanceToNow(session.lastActive, { addSuffix: true });

	return (
		<div className="flex items-center justify-between gap-4 py-4">
			<div className="flex items-center gap-3">
				<div className="p-2 bg-muted rounded-lg shrink-0">
					<DeviceIcon className="h-5 w-5 text-muted-foreground" />
				</div>
				<div className="space-y-0.5 min-w-0">
					<div className="flex items-center gap-2">
						<span className="text-sm font-medium">{session.deviceName}</span>
						{session.isCurrent && <span className="text-xs font-medium text-primary">Current</span>}
					</div>
					<div className="flex items-center gap-2 text-xs text-muted-foreground">
						<BrowserIcon className="h-3 w-3 shrink-0" />
						<span>
							{session.browser} on {session.os}
						</span>
						<span>·</span>
						<span className="whitespace-nowrap">{lastActiveText}</span>
					</div>
				</div>
			</div>

			{!session.isCurrent && (
				<AlertDialog>
					<AlertDialogTrigger asChild>
						<Button
							variant="ghost"
							size="sm"
							disabled={isRevoking}
							className="text-muted-foreground hover:text-destructive shrink-0"
						>
							{isRevoking ? (
								<Loader2 className="h-4 w-4 animate-spin" />
							) : (
								<LogOut className="h-4 w-4" />
							)}
							<span className="sr-only">Sign out this session</span>
						</Button>
					</AlertDialogTrigger>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>Sign out this device?</AlertDialogTitle>
							<AlertDialogDescription>
								This will sign out the session on {session.deviceName} ({session.browser} on{" "}
								{session.os}).
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Cancel</AlertDialogCancel>
							<AlertDialogAction onClick={onRevoke}>Sign out</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			)}
		</div>
	);
}

/** Number of sessions to show initially and load per page */
const SESSIONS_PER_PAGE = 3;

/**
 * Inner sessions list component with React Query hooks
 */
function SessionsListInner({ onSessionRevoked, onAllSessionsRevoked }: SessionsListProps) {
	const isMobile = useIsMobile();
	const { data: sessions, isLoading, error } = useSessions();
	const revokeSession = useRevokeSession();
	const revokeAllSessions = useRevokeAllSessions();

	// Pagination state
	const [visibleCount, setVisibleCount] = useState(SESSIONS_PER_PAGE);

	// Sort sessions: current session first, then by most recent
	const sortedSessions = sessions
		? [...sessions].sort((a, b) => {
				if (a.isCurrent) return -1;
				if (b.isCurrent) return 1;
				return new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime();
			})
		: [];

	const otherSessions = sortedSessions.filter((s) => !s.isCurrent);
	const visibleSessions = sortedSessions.slice(0, visibleCount);
	const hasMore = visibleCount < sortedSessions.length;
	const remainingCount = sortedSessions.length - visibleCount;

	const handleLoadMore = () => {
		setVisibleCount((prev) => Math.min(prev + SESSIONS_PER_PAGE, sortedSessions.length));
	};

	const handleRevokeSession = async (sessionId: string) => {
		try {
			await revokeSession.mutateAsync(sessionId);
			onSessionRevoked?.(sessionId);
			toast.success("Session signed out", {
				description: "The device has been signed out successfully.",
			});
		} catch {
			toast.error("Failed to sign out session", {
				description: "Please try again.",
			});
		}
	};

	const handleRevokeAllSessions = async () => {
		try {
			await revokeAllSessions.mutateAsync();
			onAllSessionsRevoked?.();
			toast.success("All sessions signed out", {
				description: "All other devices have been signed out.",
			});
		} catch {
			toast.error("Failed to sign out sessions", {
				description: "Please try again.",
			});
		}
	};

	if (isLoading) {
		return (
			<div className="divide-y divide-border max-w-md">
				{[1, 2, 3].map((i) => (
					<SessionItemSkeleton key={i} />
				))}
			</div>
		);
	}

	if (error) {
		return (
			<div className="py-4 text-sm text-destructive">
				Failed to load sessions. Please refresh the page.
			</div>
		);
	}

	if (!sessions || sessions.length === 0) {
		return <p className="text-xs text-muted-foreground max-w-md">No active sessions found.</p>;
	}

	return (
		<div className="space-y-4">
			{otherSessions.length > 0 && (
				<div className={cn("max-w-md", !isMobile && "flex justify-end")}>
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button
								variant="outline"
								size="sm"
								disabled={revokeAllSessions.isPending}
								className={isMobile ? "h-12 w-full" : ""}
							>
								{revokeAllSessions.isPending ? (
									<>
										<Loader2 className="mr-2 h-4 w-4 animate-spin" />
										Signing out...
									</>
								) : (
									"Sign out all others"
								)}
							</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Sign out all other devices?</AlertDialogTitle>
								<AlertDialogDescription>
									This will sign out {otherSessions.length} other session
									{otherSessions.length > 1 ? "s" : ""}. You'll remain signed in on this device.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>Cancel</AlertDialogCancel>
								<AlertDialogAction onClick={handleRevokeAllSessions}>
									Sign out all
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</div>
			)}

			<div className="divide-y divide-border max-w-md">
				{visibleSessions.map((session) => (
					<SessionItem
						key={session.id}
						session={session}
						isRevoking={revokeSession.isPending && revokeSession.variables === session.id}
						onRevoke={() => handleRevokeSession(session.id)}
					/>
				))}
			</div>

			{/* Load more button */}
			{hasMore && (
				<div className="max-w-md pt-2">
					<Button
						variant="ghost"
						size="sm"
						onClick={handleLoadMore}
						className="w-full text-muted-foreground hover:text-foreground"
					>
						Load {remainingCount} more session{remainingCount !== 1 ? "s" : ""}
					</Button>
				</div>
			)}

			{sortedSessions.length === 1 && (
				<p className="text-xs text-muted-foreground max-w-md">This is your only active session.</p>
			)}
		</div>
	);
}

/**
 * Sessions list component for managing active sessions.
 *
 * Features:
 * - List of active sessions with device info
 * - Current session indicator
 * - Sign out individual sessions
 * - Sign out all other sessions
 *
 * Includes its own QueryProvider for use as a standalone React island.
 *
 * @example
 * ```tsx
 * <SessionsList
 *   onSessionRevoked={(id) => console.log('Revoked:', id)}
 *   onAllSessionsRevoked={() => console.log('All revoked')}
 * />
 * ```
 */
export function SessionsList(props: SessionsListProps) {
	return (
		<QueryProvider>
			<SessionsListInner {...props} />
		</QueryProvider>
	);
}
