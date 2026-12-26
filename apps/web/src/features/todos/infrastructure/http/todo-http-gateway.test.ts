import { afterEach, describe, expect, it, vi } from "vitest";

import { TodoHttpGateway } from "./todo-http-gateway";

const todoResponse = {
  id: "6f0dfd9f-6b6e-4918-9312-8c0f7f54631d",
  title: "Write the release notes",
  completed: false,
  createdAt: "2026-01-05T09:00:00.000Z",
  updatedAt: null,
};

function givenApiResponse(response: () => Response) {
  vi.stubGlobal("fetch", async () => response());
}

describe("Todo HTTP gateway", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("Given stored todos, when they are listed, then each one is parsed", async () => {
    givenApiResponse(() => Response.json({ todos: [todoResponse] }));

    const result = await new TodoHttpGateway().listTodos();

    expect(result).toEqual({
      success: true,
      todos: [{ ...todoResponse, createdAt: new Date(todoResponse.createdAt) }],
    });
  });

  it("Given a title, when a todo is created, then the created todo is parsed", async () => {
    givenApiResponse(() =>
      Response.json({ todo: todoResponse }, { status: 201 }),
    );

    const result = await new TodoHttpGateway().createTodo({
      title: todoResponse.title,
    });

    expect(result).toEqual({
      success: true,
      todo: { ...todoResponse, createdAt: new Date(todoResponse.createdAt) },
    });
  });

  it.each([
    ["no todo list", {}],
    ["one invalid todo", { todos: [todoResponse, { id: "not-a-uuid" }] }],
  ])(
    "Given a response with %s, when todos are listed, then the response is invalid",
    async (_case, body) => {
      givenApiResponse(() => Response.json(body));

      const result = await new TodoHttpGateway().listTodos();

      expect(result).toMatchObject({
        success: false,
        error: { code: "TODO_GATEWAY_INVALID_RESPONSE" },
      });
    },
  );

  it("Given a response without a todo, when a todo is created, then the response is invalid", async () => {
    givenApiResponse(() => Response.json({}, { status: 201 }));

    const result = await new TodoHttpGateway().createTodo({
      title: todoResponse.title,
    });

    expect(result).toMatchObject({
      success: false,
      error: { code: "TODO_GATEWAY_INVALID_RESPONSE" },
    });
  });

  it.each([
    ["answers with an error", () => new Response(null, { status: 503 })],
    [
      "cannot be reached",
      () => {
        throw new TypeError("Failed to fetch");
      },
    ],
  ])(
    "Given an API that %s, when todos are listed, then the gateway is unavailable",
    async (_case, response) => {
      givenApiResponse(response);

      const result = await new TodoHttpGateway().listTodos();

      expect(result).toMatchObject({
        success: false,
        error: { code: "TODO_GATEWAY_UNAVAILABLE" },
      });
    },
  );
});
