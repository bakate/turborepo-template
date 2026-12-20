import type { TodoPage } from "#src/modules/todos/application/ports/todo-repository.port";
import { CompleteTodoUseCase } from "#src/modules/todos/application/use-cases/complete-todo.use-case";
import { CreateTodoUseCase } from "#src/modules/todos/application/use-cases/create-todo.use-case";
import { ListTodosUseCase } from "#src/modules/todos/application/use-cases/list-todos.use-case";
import { todoTitleSchema } from "#src/modules/todos/domain/todo-title";
import { InMemoryTodoRepository } from "#src/modules/todos/infrastructure/persistence/in-memory-todo.repository";
import type { Clock } from "#src/shared/application/ports/clock";
import type { IdGenerator } from "#src/shared/application/ports/id-generator";

const millisecondsPerMinute = 60_000;

export function createSystemUnderTest() {
  let currentTime = new Date("2026-01-05T09:00:00.000Z");
  let generatedIds = 0;

  const clock: Clock = { now: () => new Date(currentTime) };
  const idGenerator: IdGenerator = {
    generate: () => {
      generatedIds += 1;
      return `00000000-0000-4000-8000-${String(generatedIds).padStart(12, "0")}`;
    },
  };
  const todoRepository = new InMemoryTodoRepository();

  const createTodo = new CreateTodoUseCase({
    todoRepository,
    clock,
    idGenerator,
  });
  const completeTodo = new CompleteTodoUseCase({ todoRepository, clock });
  const listTodos = new ListTodosUseCase({ todoRepository });

  return {
    now: () => clock.now(),
    passTime: ({ minutes }: { readonly minutes: number }) => {
      currentTime = new Date(
        currentTime.getTime() + minutes * millisecondsPerMinute,
      );
    },
    createTodo: (title: string) =>
      createTodo.execute({ title: todoTitleSchema.parse(title) }),
    completeTodo: (id: string) => completeTodo.execute({ id }),
    listTodos: (page: TodoPage = { limit: 20, offset: 0 }) =>
      listTodos.execute({ page }),
  };
}
