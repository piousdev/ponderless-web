import { logger as honoLogger } from "hono/logger";

function formatLog(message: string, ...rest: string[]): void {
	const timestamp = new Date().toISOString();
	console.log(`[${timestamp}]`, message, ...rest);
}

export const requestLogger = honoLogger(formatLog);
