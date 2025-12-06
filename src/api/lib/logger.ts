/**
 * Structured logger for application-wide logging.
 * Uses pino-style structured logging format.
 */

type LogLevel = "info" | "warn" | "error" | "debug";

interface LogData {
	err?: unknown;
	[key: string]: unknown;
}

function formatMessage(level: LogLevel, data: LogData | undefined, message: string): void {
	const timestamp = new Date().toISOString();
	const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

	if (data && Object.keys(data).length > 0) {
		// Handle error objects specially
		if (data.err instanceof Error) {
			const errData = {
				...data,
				err: {
					message: data.err.message,
					name: data.err.name,
					stack: data.err.stack,
				},
			};
			// biome-ignore lint/suspicious/noConsole: Logger is the only place console should be used
			console.log(prefix, message, JSON.stringify(errData));
		} else {
			// biome-ignore lint/suspicious/noConsole: Logger is the only place console should be used
			console.log(prefix, message, JSON.stringify(data));
		}
	} else {
		// biome-ignore lint/suspicious/noConsole: Logger is the only place console should be used
		console.log(prefix, message);
	}
}

/**
 * Structured logger with pino-style API.
 *
 * @example
 * ```ts
 * // Simple log
 * logger.info("Server started");
 *
 * // Log with data
 * logger.info({ userId, action }, "User performed action");
 *
 * // Log error
 * logger.error({ err: error, userId }, "Operation failed");
 * ```
 */
export const logger = {
	info(dataOrMessage: LogData | string, message?: string): void {
		if (typeof dataOrMessage === "string") {
			formatMessage("info", undefined, dataOrMessage);
		} else {
			formatMessage("info", dataOrMessage, message || "");
		}
	},

	warn(dataOrMessage: LogData | string, message?: string): void {
		if (typeof dataOrMessage === "string") {
			formatMessage("warn", undefined, dataOrMessage);
		} else {
			formatMessage("warn", dataOrMessage, message || "");
		}
	},

	error(dataOrMessage: LogData | string, message?: string): void {
		if (typeof dataOrMessage === "string") {
			formatMessage("error", undefined, dataOrMessage);
		} else {
			formatMessage("error", dataOrMessage, message || "");
		}
	},

	debug(dataOrMessage: LogData | string, message?: string): void {
		if (typeof dataOrMessage === "string") {
			formatMessage("debug", undefined, dataOrMessage);
		} else {
			formatMessage("debug", dataOrMessage, message || "");
		}
	},
};

/**
 * Create a child logger with preset context data.
 *
 * @example
 * ```ts
 * const userLogger = createChildLogger({ userId: "123" });
 * userLogger.info("Action performed"); // Includes userId in all logs
 * ```
 */
export function createChildLogger(context: LogData) {
	return {
		info(dataOrMessage: LogData | string, message?: string): void {
			if (typeof dataOrMessage === "string") {
				logger.info(context, dataOrMessage);
			} else {
				logger.info({ ...context, ...dataOrMessage }, message);
			}
		},

		warn(dataOrMessage: LogData | string, message?: string): void {
			if (typeof dataOrMessage === "string") {
				logger.warn(context, dataOrMessage);
			} else {
				logger.warn({ ...context, ...dataOrMessage }, message);
			}
		},

		error(dataOrMessage: LogData | string, message?: string): void {
			if (typeof dataOrMessage === "string") {
				logger.error(context, dataOrMessage);
			} else {
				logger.error({ ...context, ...dataOrMessage }, message);
			}
		},

		debug(dataOrMessage: LogData | string, message?: string): void {
			if (typeof dataOrMessage === "string") {
				logger.debug(context, dataOrMessage);
			} else {
				logger.debug({ ...context, ...dataOrMessage }, message);
			}
		},
	};
}
