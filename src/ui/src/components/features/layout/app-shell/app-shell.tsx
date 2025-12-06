"use client";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth";
import { Header } from "../header";
import { Sidebar } from "../sidebar";
import type { AppShellProps } from "./app-shell.types";

/**
 * Application shell with sidebar, header, and main content area.
 *
 * Uses shadcn/ui sidebar blocks pattern with:
 * - Collapsible sidebar with icon mode
 * - SidebarRail for keyboard toggle
 * - Tooltips for collapsed nav items (provided by SidebarProvider)
 * - Header with notifications and user menu
 * - Main content area with proper spacing
 * - AuthProvider for reactive session state across components
 *
 * @example
 * ```tsx
 * <AppShell user={user} title="Dashboard" pathname="/dashboard">
 *   <DashboardContent />
 * </AppShell>
 * ```
 */
export function AppShell({ user, title, pathname = "/", sections, children }: AppShellProps) {
	return (
		<AuthProvider initialUser={user}>
			<SidebarProvider>
				<Sidebar user={user} pathname={pathname} sections={sections} />
				<SidebarInset>
					<Header user={user} title={title} pathname={pathname} />
					<div className="flex flex-1 flex-col gap-4 p-4 pt-0">{children}</div>
				</SidebarInset>
				<Toaster />
			</SidebarProvider>
		</AuthProvider>
	);
}
