import { Creem } from "creem";
import { creemConfig } from "./config";

/**
 * Singleton Creem SDK client instance.
 * The Creem SDK handles authentication, retries, and type safety.
 */
let creemClient: Creem | null = null;

/**
 * Get the Creem SDK client instance.
 * Creates a new instance on first call (lazy initialization).
 */
export function getCreemClient(): Creem {
	if (!creemClient) {
		creemClient = new Creem();
	}
	return creemClient;
}

/**
 * Get the API key for Creem API calls.
 * Used when making direct API calls or passing to SDK methods.
 */
export function getCreemApiKey(): string {
	return creemConfig.apiKey;
}

export { creemConfig };
