import { describe, expect, it } from "vitest";

import { TODO_CONCURRENT_MODIFICATION } from "#src/modules/todos/application/ports/todo-repository.port";
import { TODO_NOT_FOUND } from "#src/modules/todos/application/use-cases/complete-todo.use-case";
import { TODO_ALREADY_COMPLETED } from "#src/modules/todos/domain/todo";
import { createSystemUnderTest } from "#src/modules/todos/test/create-system-under-test";

const unknownTodoId = "6f0dfd9f-6b6e-4918-9312-8c0f7f54631d";

describe("Todos module: create, complete and list todos", () => {
  it("Given a title, when a todo is created, then it is open, dated now and listed", async () => {
    const system = createSystemUnderTest();

    const todo = await system.createTodo("Write the release notes");

    expect(todo).toMatchObject({
      title: "Write the release notes",
      completed: false,
      createdAt: system.now(),
      updatedAt: null,
    });
    expect(await system.listTodos()).toEqual([todo]);
  });

  it("Given an open todo, when it is completed, then it is completed at the current time", async () => {
    const system = createSystemUnderTest();
    const todo = await system.createTodo("Write the release notes");
    system.passTime({ minutes: 30 });

    const result = await system.completeTodo(todo.id);

    expect(result.success).toBe(true);
    expect(await system.listTodos()).toEqual([
      expect.objectContaining({
        id: todo.id,
        completed: true,
        updatedAt: system.now(),
      }),
    ]);
  });

  it("Given a completed todo, when it is completed again, then it is refused and its completion time is kept", async () => {
    const system = createSystemUnderTest();
    const todo = await system.createTodo("Write the release notes");
    await system.completeTodo(todo.id);
    const firstCompletion = system.now();
    system.passTime({ minutes: 30 });

    const result = await system.completeTodo(todo.id);

    expect(result).toEqual({
      success: false,
      error: expect.objectContaining({ code: TODO_ALREADY_COMPLETED }),
    });
    expect(await system.listTodos()).toEqual([
      expect.objectContaining({ updatedAt: firstCompletion }),
    ]);
  });

  it("Given an open todo, when two requests complete it at the same time, then one succeeds and the other is told it was modified", async () => {
    const system = createSystemUnderTest();
    const todo = await system.createTodo("Write the release notes");

    const results = await Promise.all([
      system.completeTodo(todo.id),
      system.completeTodo(todo.id),
    ]);

    expect(results.filter((result) => result.success)).toHaveLength(1);
    expect(results.find((result) => !result.success)).toEqual({
      success: false,
      error: expect.objectContaining({ code: TODO_CONCURRENT_MODIFICATION }),
    });
  });

  it("Given no todo with this id, when it is completed, then it is not found", async () => {
    const system = createSystemUnderTest();

    const result = await system.completeTodo(unknownTodoId);

    expect(result).toEqual({
      success: false,
      error: expect.objectContaining({ code: TODO_NOT_FOUND }),
    });
  });

  it("Given three todos created a minute apart, when the first page of two is listed, then the two most recent come first", async () => {
    const system = createSystemUnderTest();
    for (const title of ["First", "Second", "Third"]) {
      await system.createTodo(title);
      system.passTime({ minutes: 1 });
    }

    const page = await system.listTodos({ limit: 2, offset: 0 });

    expect(page.map((todo) => todo.title)).toEqual(["Third", "Second"]);
  });

  it("Given three todos created a minute apart, when the second page of two is listed, then only the oldest remains", async () => {
    const system = createSystemUnderTest();
    for (const title of ["First", "Second", "Third"]) {
      await system.createTodo(title);
      system.passTime({ minutes: 1 });
    }

    const page = await system.listTodos({ limit: 2, offset: 2 });

    expect(page.map((todo) => todo.title)).toEqual(["First"]);
  });
});
