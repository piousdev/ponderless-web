/**
 * Theme options
 */
export type Theme = "light" | "dark" | "system";

/**
 * Theme switcher props
 */
export interface ThemeSwitcherProps {
	/** Initial theme value */
	readonly defaultTheme?: Theme;
	/** Callback when theme changes */
	readonly onThemeChange?: (theme: Theme) => void;
}
