import { app } from "./app";
import { initializeJobs, shutdownJobs } from "./jobs";

function getPort(): number {
	const port = process.env.API_PORT;
	if (!port) {
		throw new Error("API_PORT environment variable is required");
	}
	return Number.parseInt(port, 10);
}

const port = getPort();

const server = Bun.serve({
	port,
	fetch: app.fetch,
});

console.log(`API server running on http://localhost:${server.port}`);

// Initialize scheduled jobs after server starts
initializeJobs();

// Graceful shutdown handling
process.on("SIGINT", () => {
	console.log("\nShutting down gracefully...");
	shutdownJobs();
	process.exit(0);
});

process.on("SIGTERM", () => {
	console.log("\nReceived SIGTERM, shutting down...");
	shutdownJobs();
	process.exit(0);
});
