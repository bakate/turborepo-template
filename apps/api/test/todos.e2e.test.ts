import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { TODO_NOT_FOUND } from "#src/modules/todos/application/use-cases/complete-todo.use-case";
import { TODO_ALREADY_COMPLETED } from "#src/modules/todos/domain/todo";
import { TODO_TITLE_MAX_LENGTH } from "#src/modules/todos/domain/todo-title";
import { TODOS_PAGE_SIZE_MAX } from "#src/modules/todos/presentation/http/list-todos.query";
import {
	createSystemUnderTest,
	type SystemUnderTest,
} from "./create-system-under-test";

const unknownTodoId = "6f0dfd9f-6b6e-4918-9312-8c0f7f54631d";

describe("Todos HTTP API", () => {
	let system: SystemUnderTest;

	beforeEach(async () => {
		system = await createSystemUnderTest();
	});

	afterEach(async () => {
		await system.close();
	});

	it("Given a title with surrounding spaces, when a todo is created, then it is stored with the trimmed title", async () => {
		const response = await system.createTodo({
			title: "  Write the release notes  ",
		});

		expect(response.status).toBe(201);
		expect(response.body.todo).toMatchObject({
			title: "Write the release notes",
			completed: false,
			createdAt: system.now().toISOString(),
			updatedAt: null,
		});
		expect((await system.listTodos()).body.todos).toEqual([response.body.todo]);
	});

	it("Given a blank title, when a todo is created, then the request is rejected on the title", async () => {
		const response = await system.createTodo({ title: "   " });

		expect(response.status).toBe(400);
		expect(response.body.error.code).toBe("VALIDATION_FAILED");
		expect(response.body.error.details[0].path).toEqual(["title"]);
	});

	it("Given a title over the maximum length, when a todo is created, then the request is rejected", async () => {
		const response = await system.createTodo({
			title: "x".repeat(TODO_TITLE_MAX_LENGTH + 1),
		});

		expect(response.status).toBe(400);
	});

	it("Given three todos created a minute apart, when the first page of two is requested, then the two most recent come first", async () => {
		for (const title of ["First", "Second", "Third"]) {
			await system.createTodo({ title });
			system.passTime({ minutes: 1 });
		}

		const response = await system.listTodos({ limit: 2, offset: 0 });

		expect(response.status).toBe(200);
		expect(
			response.body.todos.map((todo: { title: string }) => todo.title),
		).toEqual(["Third", "Second"]);
	});

	it("Given a page size over the maximum, when todos are listed, then the request is rejected", async () => {
		const response = await system.listTodos({ limit: TODOS_PAGE_SIZE_MAX + 1 });

		expect(response.status).toBe(400);
	});

	it("Given an open todo, when it is completed, then it is returned completed at the current time", async () => {
		const created = await system.createTodo({ title: "Ship it" });
		system.passTime({ minutes: 30 });

		const response = await system.completeTodo(created.body.todo.id);

		expect(response.status).toBe(200);
		expect(response.body.todo).toMatchObject({
			completed: true,
			updatedAt: system.now().toISOString(),
		});
	});

	it("Given a completed todo, when it is completed again, then it answers 409", async () => {
		const created = await system.createTodo({ title: "Ship it" });
		await system.completeTodo(created.body.todo.id);

		const response = await system.completeTodo(created.body.todo.id);

		expect(response.status).toBe(409);
		expect(response.body.error.code).toBe(TODO_ALREADY_COMPLETED);
	});

	it("Given no todo with this id, when it is completed, then it answers 404", async () => {
		const response = await system.completeTodo(unknownTodoId);

		expect(response.status).toBe(404);
		expect(response.body.error.code).toBe(TODO_NOT_FOUND);
	});

	it("Given an id that is not a UUID, when it is completed, then the request is rejected", async () => {
		const response = await system.completeTodo("not-a-uuid");

		expect(response.status).toBe(400);
	});
});
