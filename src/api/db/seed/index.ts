import { seedAdmin } from "./admin";
import { seedAiTemplates } from "./ai-templates";
import { seedCausalAnalysisExercises } from "./causal-analysis-exercises";
import { seedConjectureExercises } from "./conjecture-exercises";
import { seedModules } from "./modules";
import { seedPlans } from "./plans";

/**
 * Main seed orchestrator.
 *
 * Runs all seed functions in the correct order.
 * Each seed is idempotent (uses upsert), so safe to re-run.
 *
 * Usage: bun run db:seed
 */
async function main(): Promise<void> {
	console.log("Starting database seed...\n");

	try {
		await seedModules();
		await seedPlans();
		await seedAdmin();
		await seedAiTemplates(); // Must run before exercises (FK reference)
		await seedCausalAnalysisExercises();
		await seedConjectureExercises();

		console.log("\nSeed completed successfully!");
		process.exit(0);
	} catch (error) {
		console.error("\nSeed failed:", error);
		process.exit(1);
	}
}

main();
