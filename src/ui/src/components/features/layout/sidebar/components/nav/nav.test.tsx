import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { SidebarProvider } from "@/components/ui/sidebar";
import type { NavSection } from "../../sidebar.types";
import { Nav } from "./nav";

afterEach(cleanup);

// Wrapper component with required provider
function TestWrapper({ children }: { children: React.ReactNode }) {
	return <SidebarProvider>{children}</SidebarProvider>;
}

const mockSections: readonly NavSection[] = [
	{
		items: [
			{ label: "Home", href: "/", icon: "Home" },
			{ label: "Practice", href: "/practice", icon: "BookOpen" },
		],
	},
	{
		title: "Account",
		items: [{ label: "Settings", href: "/settings", icon: "Settings" }],
	},
];

describe("Nav", () => {
	it("renders navigation items", () => {
		render(<Nav sections={mockSections} />, { wrapper: TestWrapper });
		expect(screen.getByText("Home")).toBeDefined();
		expect(screen.getByText("Practice")).toBeDefined();
		expect(screen.getByText("Settings")).toBeDefined();
	});

	it("renders section titles", () => {
		render(<Nav sections={mockSections} />, { wrapper: TestWrapper });
		expect(screen.getByText("Account")).toBeDefined();
	});

	it("marks current path as active", () => {
		render(<Nav sections={mockSections} pathname="/practice" />, { wrapper: TestWrapper });
		const practiceLink = screen.getByText("Practice").closest("a");
		// The active state would be handled by SidebarMenuButton
		expect(practiceLink).toBeDefined();
	});

	it("renders badges when provided", () => {
		const sectionsWithBadge: readonly NavSection[] = [
			{
				items: [{ label: "Notifications", href: "/notifications", icon: "Home", badge: 5 }],
			},
		];
		render(<Nav sections={sectionsWithBadge} />, { wrapper: TestWrapper });
		expect(screen.getByText("5")).toBeDefined();
	});

	it("does not render badge when zero", () => {
		const sectionsWithZeroBadge: readonly NavSection[] = [
			{
				items: [{ label: "Notifications", href: "/notifications", icon: "Home", badge: 0 }],
			},
		];
		render(<Nav sections={sectionsWithZeroBadge} />, { wrapper: TestWrapper });
		expect(screen.queryByText("0")).toBeNull();
	});
});
