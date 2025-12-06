"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import type { Theme, ThemeSwitcherProps } from "./theme-switcher.types";

const THEME_OPTIONS: readonly { value: Theme; label: string; icon: typeof Sun }[] = [
	{ value: "light", label: "Light", icon: Sun },
	{ value: "dark", label: "Dark", icon: Moon },
	{ value: "system", label: "System", icon: Monitor },
];

/**
 * Apply theme to document
 */
function applyTheme(theme: Theme) {
	const root = document.documentElement;
	root.classList.remove("light", "dark");

	if (theme === "system") {
		const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
			? "dark"
			: "light";
		root.classList.add(systemTheme);
	} else {
		root.classList.add(theme);
	}

	localStorage.setItem("theme", theme);
}

/**
 * Get stored theme from localStorage
 */
function getStoredTheme(): Theme {
	if (typeof window === "undefined") return "system";
	return (localStorage.getItem("theme") as Theme) || "system";
}

/**
 * Theme switcher component for light/dark/system mode.
 *
 * Features:
 * - Three theme options: Light, Dark, System
 * - Persists preference in localStorage
 * - Auto-applies theme to document
 * - Toast notification on change
 *
 * @example
 * ```tsx
 * <ThemeSwitcher
 *   defaultTheme="system"
 *   onThemeChange={(theme) => console.log('Theme:', theme)}
 * />
 * ```
 */
export function ThemeSwitcher({ defaultTheme, onThemeChange }: ThemeSwitcherProps) {
	const [theme, setTheme] = useState<Theme>(defaultTheme || "system");
	const [mounted, setMounted] = useState(false);

	// Load stored theme on mount
	useEffect(() => {
		setMounted(true);
		const stored = getStoredTheme();
		setTheme(stored);
		applyTheme(stored);
	}, []);

	// Listen for system theme changes
	useEffect(() => {
		if (theme !== "system") return;

		const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
		const handleChange = () => applyTheme("system");

		mediaQuery.addEventListener("change", handleChange);
		return () => mediaQuery.removeEventListener("change", handleChange);
	}, [theme]);

	const handleThemeChange = (newTheme: Theme) => {
		setTheme(newTheme);
		applyTheme(newTheme);
		onThemeChange?.(newTheme);

		const labels: Record<Theme, string> = {
			light: "Light mode",
			dark: "Dark mode",
			system: "System preference",
		};

		toast.success("Theme updated", {
			description: `Switched to ${labels[newTheme].toLowerCase()}.`,
		});
	};

	// Prevent hydration mismatch - show skeleton
	if (!mounted) {
		return (
			<div className="grid grid-cols-3 gap-3 max-w-md">
				{[1, 2, 3].map((i) => (
					<div
						key={i}
						className="h-20 rounded-lg border-2 border-muted bg-muted/30 animate-pulse"
					/>
				))}
			</div>
		);
	}

	return (
		<RadioGroup
			value={theme}
			onValueChange={(value) => handleThemeChange(value as Theme)}
			className="grid grid-cols-3 gap-3 max-w-md"
		>
			{THEME_OPTIONS.map((option) => {
				const Icon = option.icon;
				const isSelected = theme === option.value;

				return (
					<Label
						key={option.value}
						htmlFor={`theme-${option.value}`}
						className={cn(
							"flex flex-col items-center gap-2 rounded-lg border-2 p-4 cursor-pointer transition-colors",
							isSelected
								? "border-primary bg-primary/5"
								: "border-muted hover:border-muted-foreground/25"
						)}
					>
						<RadioGroupItem value={option.value} id={`theme-${option.value}`} className="sr-only" />
						<Icon
							className={cn("h-6 w-6", isSelected ? "text-primary" : "text-muted-foreground")}
						/>
						<span
							className={cn(
								"text-sm font-medium",
								isSelected ? "text-primary" : "text-muted-foreground"
							)}
						>
							{option.label}
						</span>
					</Label>
				);
			})}
		</RadioGroup>
	);
}
