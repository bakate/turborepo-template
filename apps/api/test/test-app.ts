import "reflect-metadata";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { Pool } from "pg";

import { configureApp } from "../src/app.setup";
import { AppModule } from "../src/modules/app.module";
import { DATABASE_POOL } from "../src/shared/infrastructure/database/database.module";

export type TestApp = {
	readonly app: INestApplication;
	/** Empties every table between tests (no-op with in-memory storage). */
	readonly resetDatabase: () => Promise<void>;
};

export async function createTestApp(): Promise<TestApp> {
	const moduleRef = await Test.createTestingModule({
		imports: [AppModule],
	}).compile();

	const app = moduleRef.createNestApplication({ bufferLogs: true });
	configureApp({ app });
	await app.init();

	const pool = app.get<Pool | null>(DATABASE_POOL);

	return {
		app,
		resetDatabase: async () => {
			await pool?.query("TRUNCATE TABLE todos");
		},
	};
}
