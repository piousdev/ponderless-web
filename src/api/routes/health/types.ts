export type DependencyStatus = "ok" | "error";

export type HealthResponse = {
	readonly status: "ok" | "degraded";
	readonly version: string;
	readonly timestamp: string;
	readonly uptime: string;
	readonly memory: {
		readonly heapUsed: string;
		readonly heapTotal: string;
		readonly rss: string;
	};
	readonly dependencies: {
		readonly database: DependencyStatus;
	};
};
