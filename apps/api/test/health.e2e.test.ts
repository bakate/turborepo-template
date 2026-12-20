import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { REQUEST_ID_HEADER } from "#src/shared/infrastructure/logging/request-id";
import {
  createSystemUnderTest,
  type SystemUnderTest,
} from "./create-system-under-test";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe("Health HTTP API", () => {
  let system: SystemUnderTest;

  beforeEach(async () => {
    system = await createSystemUnderTest();
  });

  afterEach(async () => {
    await system.close();
  });

  it("Given the configured persistence, when readiness is checked, then the API reports the database state", async () => {
    const response = await system.checkReadiness();

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "ok",
      database: system.persistence === "postgres" ? "up" : "disabled",
    });
  });

  it("Given a caller request id, when liveness is checked, then the same id is returned", async () => {
    const response = await system.checkLiveness({ requestId: "trace-me-123" });

    expect(response.status).toBe(200);
    expect(response.headers[REQUEST_ID_HEADER]).toBe("trace-me-123");
  });

  it("Given an unsafe request id, when liveness is checked, then a generated id replaces it", async () => {
    const unsafeRequestId = `forged\tlevel=fatal ${"x".repeat(200)}`;

    const response = await system.checkLiveness({ requestId: unsafeRequestId });

    expect(response.headers[REQUEST_ID_HEADER]).toMatch(uuidPattern);
  });
});
