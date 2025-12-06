import type { Context } from "hono";
import packageJson from "../../../../package.json";
import { formatBytes, formatDateTime, formatDuration } from "../../lib/utils";
import { checkDatabase } from "./checks";
import type { HealthResponse } from "./types";

export async function getHealth(c: Context): Promise<Response> {
	const memoryUsage = process.memoryUsage();
	const databaseStatus = await checkDatabase();
	const status = databaseStatus === "ok" ? "ok" : "degraded";

	const response: HealthResponse = {
		status,
		version: packageJson.version,
		timestamp: formatDateTime(new Date()),
		uptime: formatDuration(process.uptime()),
		memory: {
			heapUsed: formatBytes(memoryUsage.heapUsed),
			heapTotal: formatBytes(memoryUsage.heapTotal),
			rss: formatBytes(memoryUsage.rss),
		},
		dependencies: {
			database: databaseStatus,
		},
	};

	return c.json(response, status === "ok" ? 200 : 503);
}
