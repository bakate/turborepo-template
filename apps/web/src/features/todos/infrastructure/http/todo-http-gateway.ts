import { z } from "zod";

import type {
  CreateTodoCommand,
  CreateTodoResult,
  ListTodosResult,
  TodoGateway,
} from "#src/features/todos/application/ports/todo-gateway";
import { todoSchema } from "#src/features/todos/domain/todo";
import type {
  TodosControllerCreateData,
  TodosControllerListData,
} from "#src/generated/api/types.gen";

const todosUrl = "/api/todos" satisfies TodosControllerListData["url"];

const listTodosResponseSchema = z.object({ todos: z.array(todoSchema) });
const createTodoResponseSchema = z.object({ todo: todoSchema });

export class TodoHttpGateway implements TodoGateway {
  async listTodos(): Promise<ListTodosResult> {
    try {
      const response = await fetch(todosUrl);

      if (!response.ok) {
        return createListTodosUnavailableResult();
      }

      const body = listTodosResponseSchema.safeParse(await response.json());

      if (!body.success) {
        return createListTodosInvalidResponseResult();
      }

      return { success: true, todos: body.data.todos };
    } catch {
      return createListTodosUnavailableResult();
    }
  }

  async createTodo({ title }: CreateTodoCommand): Promise<CreateTodoResult> {
    try {
      const requestBody = {
        title,
      } satisfies TodosControllerCreateData["body"];
      const response = await fetch(todosUrl, {
        body: JSON.stringify(requestBody),
        headers: {
          "Content-Type": "application/json",
        },
        method: "POST",
      });

      if (!response.ok) {
        return createTodoUnavailableResult();
      }

      const body = createTodoResponseSchema.safeParse(await response.json());

      if (!body.success) {
        return createTodoInvalidResponseResult();
      }

      return { success: true, todo: body.data.todo };
    } catch {
      return createTodoUnavailableResult();
    }
  }
}

function createListTodosUnavailableResult(): ListTodosResult {
  return {
    success: false,
    error: {
      code: "TODO_GATEWAY_UNAVAILABLE",
      message: "Todo API is unavailable.",
    },
  };
}

function createListTodosInvalidResponseResult(): ListTodosResult {
  return {
    success: false,
    error: {
      code: "TODO_GATEWAY_INVALID_RESPONSE",
      message: "Todo API returned an invalid response.",
    },
  };
}

function createTodoUnavailableResult(): CreateTodoResult {
  return {
    success: false,
    error: {
      code: "TODO_GATEWAY_UNAVAILABLE",
      message: "Todo API is unavailable.",
    },
  };
}

function createTodoInvalidResponseResult(): CreateTodoResult {
  return {
    success: false,
    error: {
      code: "TODO_GATEWAY_INVALID_RESPONSE",
      message: "Todo API returned an invalid response.",
    },
  };
}
