import { defineConfig } from "drizzle-kit";

import { loadEnvFile } from "./src/config/load-env-file";

loadEnvFile();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/shared/infrastructure/database/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://app:app@localhost:5432/app",
  },
  strict: true,
  verbose: true,
});
