import {
	Global,
	Inject,
	Logger,
	Module,
	type OnApplicationShutdown,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

/** The pg connection pool, or null when PERSISTENCE is memory. */
export const DATABASE_POOL = Symbol("DATABASE_POOL");
/** The typed Drizzle client, or null when PERSISTENCE is memory. */
export const DATABASE = Symbol("DATABASE");

@Global()
@Module({
	providers: [
		{
			provide: DATABASE_POOL,
			inject: [ConfigService],
			useFactory: (configService: ConfigService): Pool | null => {
				if (configService.getOrThrow<string>("PERSISTENCE") === "memory") {
					new Logger("Database").log(
						"PERSISTENCE=memory: using in-memory repositories.",
					);
					return null;
				}

				return new Pool({
					connectionString: configService.getOrThrow<string>("DATABASE_URL"),
					max: configService.getOrThrow<number>("DATABASE_POOL_MAX"),
				});
			},
		},
		{
			provide: DATABASE,
			inject: [DATABASE_POOL],
			useFactory: (pool: Pool | null): Database | null =>
				pool === null ? null : drizzle(pool, { schema }),
		},
	],
	exports: [DATABASE, DATABASE_POOL],
})
export class DatabaseModule implements OnApplicationShutdown {
	constructor(@Inject(DATABASE_POOL) private readonly pool: Pool | null) {}

	/** Closes the connections cleanly on SIGTERM (rolling deploys). */
	async onApplicationShutdown(): Promise<void> {
		await this.pool?.end();
	}
}
