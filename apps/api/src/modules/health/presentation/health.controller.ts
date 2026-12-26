import { Controller, Get, HttpStatus, Inject } from "@nestjs/common";
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from "@nestjs/swagger";
// biome-ignore lint/plugin/presentation-imports: the readiness probe checks the pool itself, with no use case.
import type { Pool } from "pg";

// biome-ignore lint/plugin/presentation-imports: the readiness probe checks the pool itself, with no use case.
import { DATABASE_POOL } from "#src/shared/infrastructure/database/database.module";
import { HEALTH_CONTROLLER_PATH } from "#src/shared/presentation/api-routes";
import {
  PROBLEM_JSON_MEDIA_TYPE,
  ProblemDetailsException,
  problemDetailsOpenApiSchema,
  serverProblems,
} from "#src/shared/presentation/problem-details";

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
@Controller(HEALTH_CONTROLLER_PATH)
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
  @ApiServiceUnavailableResponse({
    description: "The database is down.",
    content: {
      [PROBLEM_JSON_MEDIA_TYPE]: {
        schema: problemDetailsOpenApiSchema({
          types: [serverProblems.unavailable.type],
          status: HttpStatus.SERVICE_UNAVAILABLE,
        }),
      },
    },
  })
  async check(): Promise<HealthResponse> {
    if (this.pool === null) {
      return { status: "ok", database: "disabled" };
    }

    try {
      await this.pool.query("SELECT 1");
    } catch {
      throw new ProblemDetailsException({
        ...serverProblems.unavailable,
        status: HttpStatus.SERVICE_UNAVAILABLE,
        detail: "The database is unreachable.",
      });
    }

    return { status: "ok", database: "up" };
  }
}
