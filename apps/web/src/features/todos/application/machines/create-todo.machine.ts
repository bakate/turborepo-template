import { assign, fromPromise, setup } from "xstate";
import type {
  CreateTodoCommand,
  CreateTodoResult,
  TodoGateway,
  TodoGatewayError,
} from "#src/features/todos/application/ports/todo-gateway";
import type { Todo } from "#src/features/todos/domain/todo";

type CreateTodoErrorCode = TodoGatewayError["code"] | "TODO_CREATE_FAILED";

type CreateTodoContext = {
  readonly createdTodo: Todo | null;
  readonly errorCode: CreateTodoErrorCode | null;
  readonly submittedTitle: string;
  readonly todoGateway: TodoGateway;
};

type CreateTodoInput = {
  readonly todoGateway: TodoGateway;
};

type CreateTodoEvent =
  | { readonly type: "TODO.CREATE"; readonly title: string }
  | { readonly type: "TODO.RETRY" }
  | { readonly type: "TODO.RESET" };

const createTodoActor = fromPromise(
  async ({
    input,
  }: {
    readonly input: {
      readonly command: CreateTodoCommand;
      readonly todoGateway: TodoGateway;
    };
  }): Promise<CreateTodoResult> => input.todoGateway.createTodo(input.command),
);

export const createTodoMachine = setup({
  types: {
    context: {} as CreateTodoContext,
    events: {} as CreateTodoEvent,
    input: {} as CreateTodoInput,
  },
  actors: { createTodo: createTodoActor },
  actions: {
    assignSubmittedTitle: assign(({ event }) => {
      if (event.type !== "TODO.CREATE") {
        return {};
      }

      return { errorCode: null, submittedTitle: event.title };
    }),
    assignUnexpectedError: assign({
      errorCode: () => "TODO_CREATE_FAILED" as const,
    }),
    resetFormState: assign({
      createdTodo: () => null,
      errorCode: () => null,
      submittedTitle: () => "",
    }),
  },
}).createMachine({
  id: "createTodo",
  context: ({ input }) => ({
    createdTodo: null,
    errorCode: null,
    submittedTitle: "",
    todoGateway: input.todoGateway,
  }),
  initial: "idle",
  states: {
    idle: {
      on: {
        "TODO.CREATE": {
          target: "submitting",
          actions: "assignSubmittedTitle",
        },
        "TODO.RESET": { actions: "resetFormState" },
      },
    },
    submitting: {
      tags: ["submitting"],
      invoke: {
        src: "createTodo",
        input: ({ context }) => ({
          command: { title: context.submittedTitle },
          todoGateway: context.todoGateway,
        }),
        onDone: [
          {
            guard: ({ event }) => event.output.success,
            target: "succeeded",
            actions: assign(({ event }) => {
              if (!event.output.success) {
                return {};
              }

              return { createdTodo: event.output.todo, errorCode: null };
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
    succeeded: {
      on: {
        "TODO.CREATE": {
          target: "submitting",
          actions: "assignSubmittedTitle",
        },
        "TODO.RESET": { target: "idle", actions: "resetFormState" },
      },
    },
    failed: {
      on: {
        "TODO.CREATE": {
          target: "submitting",
          actions: "assignSubmittedTitle",
        },
        "TODO.RETRY": { target: "submitting" },
        "TODO.RESET": { target: "idle", actions: "resetFormState" },
      },
    },
  },
});
