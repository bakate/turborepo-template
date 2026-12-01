import { describe, expect, it } from "vitest";

import { validateAppConfig } from "./app.config";

const databaseUrl = "postgres://app:app@localhost:5432/app";

describe("validateAppConfig", () => {
	it("returns defaults when optional variables are missing", () => {
		const config = validateAppConfig({});

		expect(config).toEqual({
			NODE_ENV: "development",
			LOG_LEVEL: "info",
			PERSISTENCE: "memory",
			DATABASE_URL: undefined,
			DATABASE_POOL_MAX: 10,
			PORT: 3000,
			CORS_ORIGIN: undefined,
			API_RATE_LIMIT_TTL_MS: 60_000,
			API_RATE_LIMIT_LIMIT: 100,
		});
	});

	it("coerces numeric environment variables", () => {
		const config = validateAppConfig({
			PORT: "3100",
			API_RATE_LIMIT_TTL_MS: "120000",
			API_RATE_LIMIT_LIMIT: "50",
		});

		expect(config.PORT).toBe(3100);
		expect(config.API_RATE_LIMIT_TTL_MS).toBe(120_000);
		expect(config.API_RATE_LIMIT_LIMIT).toBe(50);
	});

	it("fails fast when numeric variables are invalid", () => {
		expect(() => validateAppConfig({ PORT: "not-a-port" })).toThrow(
			"Invalid API environment configuration",
		);
	});

	it("rejects a database URL that is not a PostgreSQL connection string", () => {
		expect(() =>
			validateAppConfig({ DATABASE_URL: "mysql://localhost:3306/app" }),
		).toThrow("DATABASE_URL");
	});

	it("never echoes a rejected secret in the error", () => {
		const secretUrl = "mysql://root:s3cr3t@db.internal/app";

		expect(() => validateAppConfig({ DATABASE_URL: secretUrl })).toThrow(
			expect.objectContaining({
				message: expect.not.stringContaining("s3cr3t"),
			}),
		);
	});

	it("keeps in-memory persistence even when a database URL is present", () => {
		expect(validateAppConfig({ DATABASE_URL: databaseUrl }).PERSISTENCE).toBe(
			"memory",
		);
	});

	it("requires a database URL when persistence is postgres", () => {
		expect(() => validateAppConfig({ PERSISTENCE: "postgres" })).toThrow(
			"DATABASE_URL is required when PERSISTENCE is postgres",
		);
	});

	it("requires postgres persistence in production", () => {
		expect(() =>
			validateAppConfig({ NODE_ENV: "production", DATABASE_URL: databaseUrl }),
		).toThrow("PERSISTENCE must be postgres in production");

		expect(
			validateAppConfig({
				NODE_ENV: "production",
				PERSISTENCE: "postgres",
				DATABASE_URL: databaseUrl,
			}).PERSISTENCE,
		).toBe("postgres");
	});
});
