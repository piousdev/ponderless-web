import type { FeedbackDeviceInfo } from "../db/schema/exercise-feedback";

/**
 * Generate a human-readable reference ID for feedback tracking.
 * Format: PREFIX-YEAR-RANDOM (e.g., "EF-2024-ABC123" or "AF-2024-XYZ789")
 *
 * @param prefix - "EF" for exercise feedback, "AF" for app feedback
 * @returns A unique reference ID
 */
export function generateReferenceId(prefix: "EF" | "AF"): string {
	const year = new Date().getFullYear();
	const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Exclude confusing chars (0,O,1,I,L)
	let random = "";
	for (let i = 0; i < 6; i++) {
		random += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return `${prefix}-${year}-${random}`;
}

/**
 * Calculate a sentiment score from rating and comment keywords.
 * Score ranges from -100 (very negative) to 100 (very positive).
 *
 * @param rating - Rating from 1-5 (optional for app feedback)
 * @param text - Comment or message text
 * @returns Sentiment score from -100 to 100
 */
export function calculateSentiment(rating?: number, text?: string): number {
	let score = 0;

	// Base score from rating (if provided)
	if (rating !== undefined) {
		// Convert 1-5 to -100 to 100
		score = (rating - 3) * 40; // 1=-80, 2=-40, 3=0, 4=40, 5=80
	}

	// Adjust based on text sentiment keywords
	if (text) {
		const lowerText = text.toLowerCase();

		// Positive keywords
		const positiveWords = [
			"great",
			"excellent",
			"amazing",
			"love",
			"helpful",
			"useful",
			"good",
			"thanks",
			"thank you",
			"perfect",
			"awesome",
			"fantastic",
			"wonderful",
			"best",
			"clear",
			"easy",
		];

		// Negative keywords
		const negativeWords = [
			"bad",
			"terrible",
			"awful",
			"hate",
			"confusing",
			"broken",
			"bug",
			"error",
			"wrong",
			"incorrect",
			"frustrating",
			"annoying",
			"useless",
			"difficult",
			"hard",
			"worse",
			"worst",
			"impossible",
			"crash",
			"fails",
		];

		let positiveCount = 0;
		let negativeCount = 0;

		for (const word of positiveWords) {
			if (lowerText.includes(word)) positiveCount++;
		}
		for (const word of negativeWords) {
			if (lowerText.includes(word)) negativeCount++;
		}

		// Add keyword-based adjustment (capped at +/- 30)
		const keywordAdjustment = Math.max(-30, Math.min(30, (positiveCount - negativeCount) * 10));
		score += keywordAdjustment;
	}

	// Clamp to -100 to 100
	return Math.max(-100, Math.min(100, Math.round(score)));
}

/**
 * Extract structured device info from user agent string.
 *
 * @param userAgent - The user agent string
 * @param screenWidth - Screen width (optional)
 * @param screenHeight - Screen height (optional)
 * @returns Structured device information
 */
export function extractDeviceInfo(
	userAgent?: string,
	screenWidth?: number,
	screenHeight?: number
): FeedbackDeviceInfo {
	const info: FeedbackDeviceInfo = {
		userAgent,
		screenWidth,
		screenHeight,
	};

	if (!userAgent) return info;

	// Detect platform
	if (/iPhone|iPad|iPod/.test(userAgent)) {
		info.platform = "iOS";
		info.device = /iPad/.test(userAgent) ? "tablet" : "mobile";
	} else if (/Android/.test(userAgent)) {
		info.platform = "Android";
		info.device = /Mobile/.test(userAgent) ? "mobile" : "tablet";
	} else if (/Windows/.test(userAgent)) {
		info.platform = "Windows";
		info.device = "desktop";
	} else if (/Mac OS X/.test(userAgent)) {
		info.platform = "macOS";
		info.device = "desktop";
	} else if (/Linux/.test(userAgent)) {
		info.platform = "Linux";
		info.device = "desktop";
	}

	// Detect browser
	if (/Chrome\/(\d+)/.test(userAgent) && !/Edg\//.test(userAgent)) {
		info.browser = "Chrome";
		const match = userAgent.match(/Chrome\/(\d+)/);
		if (match) info.browserVersion = match[1];
	} else if (/Firefox\/(\d+)/.test(userAgent)) {
		info.browser = "Firefox";
		const match = userAgent.match(/Firefox\/(\d+)/);
		if (match) info.browserVersion = match[1];
	} else if (/Safari\/(\d+)/.test(userAgent) && !/Chrome/.test(userAgent)) {
		info.browser = "Safari";
		const match = userAgent.match(/Version\/(\d+)/);
		if (match) info.browserVersion = match[1];
	} else if (/Edg\/(\d+)/.test(userAgent)) {
		info.browser = "Edge";
		const match = userAgent.match(/Edg\/(\d+)/);
		if (match) info.browserVersion = match[1];
	}

	// Detect OS version
	const osVersionPatterns: Record<string, RegExp> = {
		iOS: /OS (\d+[._]\d+)/,
		Android: /Android (\d+\.?\d*)/,
		Windows: /Windows NT (\d+\.?\d*)/,
		macOS: /Mac OS X (\d+[._]\d+)/,
	};

	if (info.platform) {
		const pattern = osVersionPatterns[info.platform];
		if (pattern) {
			const match = userAgent.match(pattern);
			if (match?.[1]) {
				info.osVersion = match[1].replace(/_/g, ".");
			}
		}
	}

	return info;
}

/**
 * Basic spam pattern detection.
 * Returns true if the text appears to be spam.
 *
 * @param text - The text to check
 * @returns true if text appears to be spam
 */
export function checkSpamPatterns(text: string): boolean {
	if (!text) return false;

	const lowerText = text.toLowerCase();

	// Check for excessive repetition
	const words = lowerText.split(/\s+/);
	if (words.length >= 5) {
		const uniqueWords = new Set(words);
		const uniqueRatio = uniqueWords.size / words.length;
		// If less than 30% unique words, likely spam
		if (uniqueRatio < 0.3) return true;
	}

	// Check for spam keywords
	const spamKeywords = [
		"buy now",
		"click here",
		"free money",
		"earn cash",
		"work from home",
		"cryptocurrency",
		"bitcoin investment",
		"forex trading",
		"casino",
		"gambling",
		"viagra",
		"cialis",
		"weight loss",
		"diet pills",
	];

	for (const keyword of spamKeywords) {
		if (lowerText.includes(keyword)) return true;
	}

	// Check for excessive URLs
	const urlPattern = /https?:\/\/[^\s]+/gi;
	const urls = text.match(urlPattern) || [];
	if (urls.length > 2) return true;

	// Check for excessive capitalization
	const upperCount = (text.match(/[A-Z]/g) || []).length;
	const letterCount = (text.match(/[a-zA-Z]/g) || []).length;
	if (letterCount > 20 && upperCount / letterCount > 0.5) return true;

	return false;
}

/**
 * Hash an IP address for privacy-preserving storage.
 * Uses SHA-256 with a salt for one-way hashing.
 *
 * @param ip - The IP address to hash
 * @returns SHA-256 hash of the IP
 */
export async function hashIP(ip: string): Promise<string> {
	const salt = "ponderless-feedback-salt-v1"; // Static salt for consistency
	const data = new TextEncoder().encode(ip + salt);
	const hashBuffer = await crypto.subtle.digest("SHA-256", data);
	const hashArray = Array.from(new Uint8Array(hashBuffer));
	return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}
