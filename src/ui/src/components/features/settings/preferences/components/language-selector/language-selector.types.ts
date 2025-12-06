/**
 * Supported language codes
 */
export type Language = "en" | "es" | "fr" | "de" | "nl";

/**
 * Language option
 */
export interface LanguageOption {
	readonly value: Language;
	readonly label: string;
	readonly nativeLabel: string;
}

/**
 * Language selector props
 */
export interface LanguageSelectorProps {
	/** Initial language value */
	readonly defaultLanguage?: Language;
	/** Callback when language changes */
	readonly onLanguageChange?: (language: Language) => void;
}
