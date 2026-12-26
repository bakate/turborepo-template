import type { TodoGatewayError } from "#src/features/todos/application/ports/todo-gateway";
import { messages } from "#src/shared/messages";

export const messageByTodoGatewayError = {
  TODO_GATEWAY_UNAVAILABLE: messages.todos.apiUnavailable,
  TODO_GATEWAY_INVALID_RESPONSE: messages.todos.apiInvalidResponse,
} as const satisfies Record<TodoGatewayError["code"], string>;
