import { faker } from "@faker-js/faker";
import { describe, expect, it } from "vitest";
import { createActor, waitFor } from "xstate";

import { type Todo, todoSchema } from "#src/features/todos/domain/todo";
import { todoListMachine } from "./todo-list.machine";

describe("todoListMachine", () => {
  it("Given a stored todo, when todos are loaded, then it is listed", async () => {
    const todoTitle = faker.lorem.words({ min: 2, max: 5 });
    const actor = createActor(todoListMachine, {
      input: {
        todoGateway: {
          async listTodos() {
            return {
              success: true,
              todos: [createTodoFixture({ title: todoTitle })],
            };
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
    actor.send({ type: "TODOS.LOAD" });

    const snapshot = await waitFor(actor, (state) => state.matches("ready"));

    expect(snapshot.context.todos).toHaveLength(1);
    expect(snapshot.context.todos[0]?.title).toBe(todoTitle);
    actor.stop();
  });

  it("Given an unavailable gateway, when todos are loaded, then its error message is shown", async () => {
    const errorMessage = faker.lorem.sentence();
    const actor = createActor(todoListMachine, {
      input: {
        todoGateway: {
          async listTodos() {
            return {
              success: false,
              error: {
                code: "TODO_GATEWAY_UNAVAILABLE",
                message: errorMessage,
              },
            };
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
    actor.send({ type: "TODOS.LOAD" });

    const snapshot = await waitFor(actor, (state) => state.matches("failed"));

    expect(snapshot.context.errorMessage).toBe(errorMessage);
    actor.stop();
  });

  it("Given a failed load, when todos are loaded again, then they are listed without the error", async () => {
    const todo = createTodoFixture();
    let gatewayIsAvailable = false;
    const actor = createActor(todoListMachine, {
      input: {
        todoGateway: {
          async listTodos() {
            return gatewayIsAvailable
              ? { success: true, todos: [todo] }
              : {
                  success: false,
                  error: {
                    code: "TODO_GATEWAY_UNAVAILABLE",
                    message: faker.lorem.sentence(),
                  },
                };
          },
          async createTodo() {
            return { success: true, todo };
          },
        },
      },
    });
    actor.start();
    actor.send({ type: "TODOS.LOAD" });
    await waitFor(actor, (state) => state.matches("failed"));
    gatewayIsAvailable = true;

    actor.send({ type: "TODOS.LOAD" });

    const snapshot = await waitFor(actor, (state) => state.matches("ready"), {
      timeout: 500,
    });
    expect(snapshot.context.todos).toEqual([todo]);
    expect(snapshot.context.errorMessage).toBeNull();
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
