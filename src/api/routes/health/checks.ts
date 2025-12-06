import { sql } from "drizzle-orm";
import { db } from "../../db";
import type { DependencyStatus } from "./types";

/**
 * Check database connectivity
 */
export async function checkDatabase(): Promise<DependencyStatus> {
	try {
		await db.execute(sql`SELECT 1`);
		return "ok";
	} catch {
		return "error";
	}
}
