import {
	format,
	formatDistance,
	formatRelative,
	isToday,
	isYesterday,
	type Locale,
	parseISO,
} from "date-fns";
import { de, enUS, es, fr, it, ja, ko, nl, pt, zhCN } from "date-fns/locale";
import type { Context } from "hono";
import { accepts } from "hono/accepts";

/**
 * Map of locale codes to date-fns locale objects.
 */
const LOCALE_MAP: Record<string, Locale> = {
	en: enUS,
	"en-US": enUS,
	"en-GB": enUS,
	es: es,
	fr: fr,
	de: de,
	pt: pt,
	it: it,
	nl: nl,
	ja: ja,
	ko: ko,
	zh: zhCN,
	"zh-CN": zhCN,
};

/**
 * Supported locale codes (for Accept-Language header parsing).
 */
const SUPPORTED_LOCALES = Object.keys(LOCALE_MAP);

/**
 * Get date-fns locale from locale code string.
 */
export function getDateFnsLocale(localeCode: string): Locale {
	return LOCALE_MAP[localeCode] ?? LOCALE_MAP[localeCode.split("-")[0] ?? "en"] ?? enUS;
}

/**
 * Get the user's locale from context.
 * Priority: 1) User profile locale, 2) Accept-Language header, 3) Default "en"
 */
export function getLocaleFromContext(c: Context, userLocale?: string | null): string {
	// First priority: user profile locale
	if (userLocale) {
		return userLocale;
	}

	// Second priority: Accept-Language header
	const acceptedLocale = accepts(c, {
		header: "Accept-Language",
		supports: SUPPORTED_LOCALES,
		default: "en",
	});

	return acceptedLocale;
}

/**
 * Format a date string or Date object for display.
 * Uses Intl.DateTimeFormat for locale-aware formatting.
 */
export function formatDateForLocale(
	date: Date | string,
	locale: string,
	options?: Intl.DateTimeFormatOptions
): string {
	const dateObj = typeof date === "string" ? parseISO(date) : date;
	const defaultOptions: Intl.DateTimeFormatOptions = {
		year: "numeric",
		month: "long",
		day: "numeric",
	};
	return new Intl.DateTimeFormat(locale, options ?? defaultOptions).format(dateObj);
}

/**
 * Format a date with time for display.
 */
export function formatDateTimeForLocale(
	date: Date | string,
	locale: string,
	options?: Intl.DateTimeFormatOptions
): string {
	const dateObj = typeof date === "string" ? parseISO(date) : date;
	const defaultOptions: Intl.DateTimeFormatOptions = {
		year: "numeric",
		month: "long",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	};
	return new Intl.DateTimeFormat(locale, options ?? defaultOptions).format(dateObj);
}

/**
 * Format a date relative to now (e.g., "Yesterday", "3 days ago").
 */
export function formatRelativeDate(date: Date | string, locale: string): string {
	const dateObj = typeof date === "string" ? parseISO(date) : date;
	const dateFnsLocale = getDateFnsLocale(locale);

	if (isToday(dateObj)) {
		return "Today";
	}

	if (isYesterday(dateObj)) {
		return "Yesterday";
	}

	return formatDistance(dateObj, new Date(), {
		addSuffix: true,
		locale: dateFnsLocale,
	});
}

/**
 * Format a date relative to another date (e.g., "last Friday at 3:00 PM").
 */
export function formatRelativeToDate(date: Date | string, baseDate: Date, locale: string): string {
	const dateObj = typeof date === "string" ? parseISO(date) : date;
	const dateFnsLocale = getDateFnsLocale(locale);

	return formatRelative(dateObj, baseDate, {
		locale: dateFnsLocale,
	});
}

/**
 * Format duration in seconds to human-readable string with locale support.
 * e.g., "2h 15m" or "45m 30s"
 */
export function formatDurationForLocale(seconds: number, _locale: string): string {
	const days = Math.floor(seconds / 86400);
	const hours = Math.floor((seconds % 86400) / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	const secs = Math.floor(seconds % 60);

	const parts: string[] = [];

	if (days > 0) {
		parts.push(`${days}d`);
	}
	if (hours > 0) {
		parts.push(`${hours}h`);
	}
	if (minutes > 0) {
		parts.push(`${minutes}m`);
	}
	if (secs > 0 || parts.length === 0) {
		parts.push(`${secs}s`);
	}

	return parts.join(" ");
}

/**
 * Format a short date (e.g., "Jan 15" or "15 Jan" based on locale).
 */
export function formatShortDate(date: Date | string, locale: string): string {
	const dateObj = typeof date === "string" ? parseISO(date) : date;
	const dateFnsLocale = getDateFnsLocale(locale);

	return format(dateObj, "MMM d", { locale: dateFnsLocale });
}

/**
 * Format date as YYYY-MM-DD (ISO date string without time).
 */
export function formatISODate(date: Date | string): string {
	const dateObj = typeof date === "string" ? parseISO(date) : date;
	return format(dateObj, "yyyy-MM-dd");
}

/**
 * Type for formatted response fields.
 */
export interface FormattedFields {
	[key: string]: string;
}

/**
 * Helper to conditionally add formatted fields based on format query param.
 */
export function addFormattedFields<T extends Record<string, unknown>>(
	data: T,
	formatHuman: boolean,
	locale: string,
	formatters: {
		field: keyof T;
		formattedField: string;
		formatter: (value: T[keyof T], locale: string) => string;
	}[]
): T & FormattedFields {
	if (!formatHuman) {
		return data as T & FormattedFields;
	}

	const formatted: FormattedFields = {};
	for (const { field, formattedField, formatter } of formatters) {
		const value = data[field];
		if (value !== null && value !== undefined) {
			formatted[formattedField] = formatter(value, locale);
		}
	}

	return { ...data, ...formatted };
}
