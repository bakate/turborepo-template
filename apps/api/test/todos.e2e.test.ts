import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createTestApp, type TestApp } from "./test-app";

describe("Todos API (e2e)", () => {
	let testApp: TestApp;
	const http = () => request(testApp.app.getHttpServer());

	beforeAll(async () => {
		testApp = await createTestApp();
	});

	beforeEach(async () => {
		await testApp.resetDatabase();
	});

	afterAll(async () => {
		await testApp.app.close();
	});

	it("creates a todo and returns it in the list", async () => {
		const created = await http()
			.post("/api/todos")
			.send({ title: "  Write the release notes  " })
			.expect(201);

		expect(created.body.todo).toMatchObject({
			title: "Write the release notes",
			completed: false,
			updatedAt: null,
		});

		const list = await http().get("/api/todos").expect(200);

		expect(list.body.todos).toHaveLength(1);
		expect(list.body.todos[0].id).toBe(created.body.todo.id);
	});

	it("rejects an invalid body with a stable error shape", async () => {
		const response = await http()
			.post("/api/todos")
			.send({ title: "" })
			.expect(400);

		expect(response.body.error.code).toBe("VALIDATION_FAILED");
		expect(response.body.error.details[0].path).toEqual(["title"]);
	});

	it("paginates, most recent first", async () => {
		for (const title of ["first", "second", "third"]) {
			await http().post("/api/todos").send({ title }).expect(201);
			// Distinct created_at values, so the expected order is deterministic.
			await new Promise((resolve) => setTimeout(resolve, 5));
		}

		const page = await http().get("/api/todos?limit=2&offset=0").expect(200);
		const titles = page.body.todos.map((todo: { title: string }) => todo.title);

		expect(titles).toEqual(["third", "second"]);
		await http().get("/api/todos?limit=500").expect(400);
	});

	it("completes a todo once, then answers 409", async () => {
		const created = await http()
			.post("/api/todos")
			.send({ title: "Ship it" })
			.expect(201);
		const id: string = created.body.todo.id;

		const completed = await http()
			.patch(`/api/todos/${id}/complete`)
			.expect(200);

		expect(completed.body.todo.completed).toBe(true);
		expect(completed.body.todo.updatedAt).not.toBeNull();

		const again = await http().patch(`/api/todos/${id}/complete`).expect(409);
		expect(again.body.error.code).toBe("TODO_ALREADY_COMPLETED");
	});

	it("answers 404 for an unknown todo and 400 for a malformed id", async () => {
		const missing = await http()
			.patch("/api/todos/6f0dfd9f-6b6e-4918-9312-8c0f7f54631d/complete")
			.expect(404);
		expect(missing.body.error.code).toBe("TODO_NOT_FOUND");

		await http().patch("/api/todos/not-a-uuid/complete").expect(400);
	});

	it("propagates the caller's request id", async () => {
		const response = await http()
			.get("/api/health/live")
			.set("x-request-id", "trace-me-123")
			.expect(200);

		expect(response.headers["x-request-id"]).toBe("trace-me-123");
	});

	it("replaces an unsafe request id with a generated one", async () => {
		const unsafeRequestId = `forged\tlevel=fatal ${"x".repeat(200)}`;

		const response = await http()
			.get("/api/health/live")
			.set("x-request-id", unsafeRequestId)
			.expect(200);

		expect(response.headers["x-request-id"]).not.toBe(unsafeRequestId);
		expect(response.headers["x-request-id"]).toMatch(
			/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
		);
	});
});
