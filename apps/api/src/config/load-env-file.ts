import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Loads apps/api/.env for standalone scripts (migrations, drizzle-kit, e2e
 * config) that run outside Nest's ConfigModule. Variables already present in
 * the environment are never overridden.
 */
export function loadEnvFile(): void {
	const envFile = resolve(__dirname, "../../.env");

	if (existsSync(envFile)) {
		process.loadEnvFile(envFile);
	}
}
