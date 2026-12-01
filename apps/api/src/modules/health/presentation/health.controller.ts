import {
	Controller,
	Get,
	Inject,
	ServiceUnavailableException,
} from "@nestjs/common";
import {
	ApiOkResponse,
	ApiOperation,
	ApiServiceUnavailableResponse,
	ApiTags,
} from "@nestjs/swagger";
import type { Pool } from "pg";

import { DATABASE_POOL } from "../../../shared/infrastructure/database/database.module";
import { createApiErrorBody } from "../../../shared/presentation/api-error";

type HealthResponse = {
	readonly status: "ok";
	readonly database: "up" | "disabled";
};

const healthResponseSchema: Extract<
	NonNullable<Parameters<typeof ApiOkResponse>[0]>,
	{ readonly schema: unknown }
>["schema"] = {
	type: "object",
	required: ["status", "database"],
	properties: {
		status: { type: "string", enum: ["ok"], example: "ok" },
		database: { type: "string", enum: ["up", "disabled"], example: "up" },
	},
};

@ApiTags("Health")
@Controller("health")
export class HealthController {
	constructor(@Inject(DATABASE_POOL) private readonly pool: Pool | null) {}

	@Get("live")
	@ApiOperation({ summary: "Liveness: the process is running" })
	@ApiOkResponse({ description: "The API process is up." })
	live(): { readonly status: "ok" } {
		return { status: "ok" };
	}

	@Get()
	@ApiOperation({
		summary: "Readiness: the API can serve traffic (database reachable)",
	})
	@ApiOkResponse({ description: "Ready.", schema: healthResponseSchema })
	@ApiServiceUnavailableResponse({ description: "The database is down." })
	async check(): Promise<HealthResponse> {
		if (this.pool === null) {
			return { status: "ok", database: "disabled" };
		}

		try {
			await this.pool.query("SELECT 1");
		} catch {
			throw new ServiceUnavailableException(
				createApiErrorBody({
					code: "SERVICE_UNAVAILABLE",
					message: "Database is unreachable.",
				}),
			);
		}

		return { status: "ok", database: "up" };
	}
}
