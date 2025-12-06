"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type { Language, LanguageOption, LanguageSelectorProps } from "./language-selector.types";

/**
 * Available languages - only English is currently supported
 */
const AVAILABLE_LANGUAGES: readonly LanguageOption[] = [
	{ value: "en", label: "English", nativeLabel: "English" },
];

/**
 * Coming soon languages - shown but not selectable
 */
const COMING_SOON_LANGUAGES: readonly LanguageOption[] = [
	{ value: "nl", label: "Dutch", nativeLabel: "Nederlands" },
	{ value: "fr", label: "French", nativeLabel: "Français" },
	{ value: "de", label: "German", nativeLabel: "Deutsch" },
	{ value: "es", label: "Spanish", nativeLabel: "Español" },
];

/**
 * Language selector component.
 *
 * Features:
 * - Currently disabled as only English is supported
 * - Shows clear message explaining why it's disabled
 * - Will enable when more languages are available
 *
 * @example
 * ```tsx
 * <LanguageSelector
 *   defaultLanguage="en"
 *   onLanguageChange={(lang) => console.log('Language:', lang)}
 * />
 * ```
 */
export function LanguageSelector({
	defaultLanguage = "en",
	onLanguageChange,
}: LanguageSelectorProps) {
	const [language, setLanguage] = useState<Language>(defaultLanguage);

	// Check if more languages are available
	const hasMultipleLanguages = AVAILABLE_LANGUAGES.length > 1;

	const handleLanguageChange = (newLanguage: Language) => {
		if (!hasMultipleLanguages) return;

		setLanguage(newLanguage);
		onLanguageChange?.(newLanguage);

		const selected = AVAILABLE_LANGUAGES.find((l) => l.value === newLanguage);
		toast.success("Language updated", {
			description: `Language set to ${selected?.label || newLanguage}.`,
		});
	};

	const selectedLanguage =
		AVAILABLE_LANGUAGES.find((l) => l.value === language) || AVAILABLE_LANGUAGES[0];

	return (
		<div className="space-y-4 max-w-md">
			<Select
				value={language}
				onValueChange={(value) => handleLanguageChange(value as Language)}
				disabled={!hasMultipleLanguages}
			>
				<SelectTrigger className="w-full sm:w-[280px]">
					<SelectValue>
						{selectedLanguage && (
							<span>
								{selectedLanguage.label} ({selectedLanguage.nativeLabel})
							</span>
						)}
					</SelectValue>
				</SelectTrigger>
				<SelectContent>
					{AVAILABLE_LANGUAGES.map((lang) => (
						<SelectItem key={lang.value} value={lang.value}>
							<div className="flex items-center gap-2">
								<span>{lang.label}</span>
								<span className="text-muted-foreground">({lang.nativeLabel})</span>
							</div>
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			{!hasMultipleLanguages && (
				<Alert
					variant="default"
					className="border-info/30 bg-info/10 text-info-foreground [&>svg]:text-info"
				>
					<Info className="h-4 w-4" />
					<AlertDescription className="text-sm text-foreground/80">
						Available only in English. More languages arriving soon:{" "}
						{COMING_SOON_LANGUAGES.map((lang, i) => (
							<span key={lang.value}>
								{lang.nativeLabel}
								{i < COMING_SOON_LANGUAGES.length - 1 ? ", " : ""}
							</span>
						))}
						.
					</AlertDescription>
				</Alert>
			)}
		</div>
	);
}
