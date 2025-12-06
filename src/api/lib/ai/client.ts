import OpenAI from "openai";

/**
 * OpenAI client singleton for AI-powered features.
 * Uses GPT-4o-mini for cost-effective inference.
 */
export const openai = new OpenAI({
	apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Default model for AI-powered exercises.
 * GPT-4o-mini provides good quality at low cost ($0.15/1M input, $0.60/1M output).
 */
export const DEFAULT_MODEL = "gpt-4o-mini" as const;
