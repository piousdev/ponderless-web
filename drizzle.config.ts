import { defineConfig } from "drizzle-kit";

export default defineConfig({
	schema: "./src/api/db/schema/index.ts",
	out: "./src/api/db/drizzle/migrations",
	dialect: "postgresql",
	dbCredentials: {
		url: process.env.DATABASE_URL!,
	},
});
