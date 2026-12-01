import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createTestApp, type TestApp } from "./test-app";

describe("Health API (e2e)", () => {
	let testApp: TestApp;

	beforeAll(async () => {
		testApp = await createTestApp();
	});

	afterAll(async () => {
		await testApp.app.close();
	});

	it("reports readiness, including the database when configured", async () => {
		const response = await request(testApp.app.getHttpServer())
			.get("/api/health")
			.expect(200);

		expect(response.body).toEqual({
			status: "ok",
			database: process.env.DATABASE_URL ? "up" : "disabled",
		});
	});
});
