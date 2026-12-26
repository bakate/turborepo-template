import { assign, fromPromise, setup } from "xstate";
import type {
  ListTodosResult,
  TodoGateway,
  TodoGatewayError,
} from "#src/features/todos/application/ports/todo-gateway";
import type { Todo } from "#src/features/todos/domain/todo";

type TodoListErrorCode = TodoGatewayError["code"] | "TODOS_LOAD_FAILED";

type TodoListContext = {
  readonly todos: readonly Todo[];
  readonly errorCode: TodoListErrorCode | null;
  readonly todoGateway: TodoGateway;
};

type TodoListInput = { readonly todoGateway: TodoGateway };

type TodoListEvent =
  { readonly type: "TODOS.LOAD" } | { readonly type: "TODOS.RETRY" };

const loadTodosActor = fromPromise(
  async ({
    input,
  }: {
    readonly input: { readonly todoGateway: TodoGateway };
  }): Promise<ListTodosResult> => input.todoGateway.listTodos(),
);

export const todoListMachine = setup({
  types: {
    context: {} as TodoListContext,
    events: {} as TodoListEvent,
    input: {} as TodoListInput,
  },
  actors: { loadTodos: loadTodosActor },
  actions: {
    assignUnexpectedError: assign({
      errorCode: () => "TODOS_LOAD_FAILED" as const,
    }),
  },
}).createMachine({
  id: "todoList",
  context: ({ input }) => ({
    todos: [],
    errorCode: null,
    todoGateway: input.todoGateway,
  }),
  initial: "idle",
  states: {
    idle: {
      on: { "TODOS.LOAD": { target: "loading" } },
    },
    loading: {
      tags: ["loading"],
      invoke: {
        src: "loadTodos",
        input: ({ context }) => ({ todoGateway: context.todoGateway }),
        onDone: [
          {
            guard: ({ event }) => event.output.success,
            target: "ready",
            actions: assign(({ event }) => {
              if (!event.output.success) {
                return {};
              }

              return { todos: event.output.todos, errorCode: null };
            }),
          },
          {
            target: "failed",
            actions: assign(({ event }) => {
              if (event.output.success) {
                return {};
              }

              return {
                errorCode: event.output.error.code,
              };
            }),
          },
        ],
        onError: {
          target: "failed",
          actions: "assignUnexpectedError",
        },
      },
    },
    ready: {
      on: { "TODOS.LOAD": { target: "loading" } },
    },
    failed: {
      on: {
        "TODOS.LOAD": { target: "loading" },
        "TODOS.RETRY": { target: "loading" },
      },
    },
  },
});
