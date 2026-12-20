import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { TODO_TITLE_MAX_LENGTH } from "#src/modules/todos/domain/todo-title";
import { TODOS_PAGE_SIZE_MAX } from "#src/modules/todos/presentation/http/list-todos.query";
import { todoProblems } from "#src/modules/todos/presentation/http/todo-problems";
import {
  PROBLEM_JSON_MEDIA_TYPE,
  requestProblems,
} from "#src/shared/presentation/problem-details";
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

  it("Given a blank title, when a todo is created, then the problem names the title as too short", async () => {
    const response = await system.createTodo({ title: "   " });

    expect(response.status).toBe(400);
    expect(response.headers["content-type"]).toContain(PROBLEM_JSON_MEDIA_TYPE);
    expect(response.body).toMatchObject({
      type: requestProblems.invalid.type,
      status: 400,
      errors: [
        {
          in: "body",
          pointer: "/title",
          code: "too_short",
          params: { minimum: 1 },
        },
      ],
    });
  });

  it("Given no title, when a todo is created, then the problem names the title as required", async () => {
    const response = await system.createTodo({});

    expect(response.body.errors).toEqual([
      { in: "body", pointer: "/title", code: "required" },
    ]);
  });

  it("Given a title over the maximum length, when a todo is created, then the problem gives the maximum", async () => {
    const response = await system.createTodo({
      title: "x".repeat(TODO_TITLE_MAX_LENGTH + 1),
    });

    expect(response.body.errors).toEqual([
      {
        in: "body",
        pointer: "/title",
        code: "too_long",
        params: { maximum: TODO_TITLE_MAX_LENGTH },
      },
    ]);
  });

  it("Given a body that is not valid JSON, when a todo is created, then the request is invalid without echoing the body", async () => {
    const response = await system.sendRawTodo('{"title": "secret-value"');

    expect(response.status).toBe(400);
    expect(response.body.type).toBe(requestProblems.invalid.type);
    expect(JSON.stringify(response.body)).not.toContain("secret-value");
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

  it("Given a page size over the maximum, when todos are listed, then the problem names the query parameter", async () => {
    const response = await system.listTodos({ limit: TODOS_PAGE_SIZE_MAX + 1 });

    expect(response.body.errors).toEqual([
      {
        in: "query",
        pointer: "/limit",
        code: "too_large",
        params: { maximum: TODOS_PAGE_SIZE_MAX },
      },
    ]);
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

  it("Given a completed todo, when it is completed again, then the problem says it is already completed", async () => {
    const created = await system.createTodo({ title: "Ship it" });
    await system.completeTodo(created.body.todo.id);

    const response = await system.completeTodo(created.body.todo.id);

    expect(response.status).toBe(409);
    expect(response.body.type).toBe(todoProblems.alreadyCompleted.type);
  });

  it("Given an open todo, when two requests complete it at the same time, then exactly one succeeds", async () => {
    const created = await system.createTodo({ title: "Ship it" });

    const responses = await Promise.all([
      system.completeTodo(created.body.todo.id),
      system.completeTodo(created.body.todo.id),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 409,
    ]);
    expect([
      todoProblems.alreadyCompleted.type,
      todoProblems.concurrentModification.type,
    ]).toContain(
      responses.find((response) => response.status === 409)?.body.type,
    );
  });

  it("Given no todo with this id, when it is completed, then the problem says it does not exist", async () => {
    const response = await system.completeTodo(unknownTodoId);

    expect(response.status).toBe(404);
    expect(response.body.type).toBe(todoProblems.notFound.type);
  });

  it("Given an id that is not a UUID, when it is completed, then the problem names the path parameter", async () => {
    const response = await system.completeTodo("not-a-uuid");

    expect(response.body.errors).toEqual([
      {
        in: "path",
        pointer: "/id",
        code: "invalid_format",
        params: { format: "uuid" },
      },
    ]);
  });

  it("Given a route that does not exist, when it is requested, then the problem says the resource is not found", async () => {
    const response = await system.requestUnknownRoute();

    expect(response.status).toBe(404);
    expect(response.body.type).toBe(requestProblems.notFound.type);
  });
});
