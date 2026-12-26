import { faker } from "@faker-js/faker";
import { describe, expect, it } from "vitest";
import { createActor, waitFor } from "xstate";

import { type Todo, todoSchema } from "#src/features/todos/domain/todo";
import { messages } from "#src/shared/messages";
import { createTodoMachine } from "./create-todo.machine";

describe("createTodoMachine", () => {
  it("Given a title, when a todo is created, then the created todo is kept", async () => {
    const todoTitle = faker.lorem.words({ min: 2, max: 5 });
    const actor = createActor(createTodoMachine, {
      input: {
        todoGateway: {
          async listTodos() {
            return { success: true, todos: [] };
          },
          async createTodo({ title }) {
            return {
              success: true,
              todo: createTodoFixture({ title }),
            };
          },
        },
      },
    });

    actor.start();
    actor.send({ type: "TODO.CREATE", title: todoTitle });

    const snapshot = await waitFor(actor, (state) =>
      state.matches("succeeded"),
    );

    expect(snapshot.context.createdTodo?.title).toBe(todoTitle);
    expect(snapshot.context.errorMessage).toBeNull();
    actor.stop();
  });

  it("Given an unavailable gateway, when a todo is created, then its error message is shown", async () => {
    const actor = createActor(createTodoMachine, {
      input: {
        todoGateway: {
          async listTodos() {
            return { success: true, todos: [] };
          },
          async createTodo() {
            return {
              success: false,
              error: { code: "TODO_GATEWAY_UNAVAILABLE" },
            };
          },
        },
      },
    });

    actor.start();
    actor.send({
      type: "TODO.CREATE",
      title: faker.lorem.words({ min: 2, max: 5 }),
    });

    const snapshot = await waitFor(actor, (state) => state.matches("failed"));

    expect(snapshot.context.errorMessage).toBe(messages.todos.apiUnavailable);
    actor.stop();
  });
});

function createTodoFixture({
  title = faker.lorem.words({ min: 2, max: 5 }),
}: {
  readonly title?: string;
} = {}): Todo {
  return todoSchema.parse({
    id: faker.string.uuid(),
    title,
    completed: false,
    createdAt: faker.date.recent(),
    updatedAt: null,
  });
}
