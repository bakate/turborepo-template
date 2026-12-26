import { resolve } from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

import { loadEnvFile } from "#src/config/load-env-file";

loadEnvFile();

async function runMigrations(): Promise<void> {
  // biome-ignore lint/style/noProcessEnv: a release script that runs without Nest, so without AppConfig.
  const connectionString = process.env.DATABASE_URL;

  if (connectionString === undefined || connectionString.length === 0) {
    throw new Error("DATABASE_URL is required to run migrations.");
  }

  const pool = new Pool({ connectionString, max: 1 });

  try {
    await migrate(drizzle(pool), {
      migrationsFolder: resolve(__dirname, "../../../../drizzle"),
    });
    process.stdout.write("Migrations applied.\n");
  } finally {
    await pool.end();
  }
}

void runMigrations().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);

  process.stderr.write(`Migration failed: ${message}\n`);
  process.exitCode = 1;
});
