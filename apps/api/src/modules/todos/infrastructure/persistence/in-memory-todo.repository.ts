import {
  TODO_CONCURRENT_MODIFICATION,
  type TodoConcurrentModificationError,
  type TodoPage,
  type TodoRepository,
} from "#src/modules/todos/application/ports/todo-repository.port";
import { Todo } from "#src/modules/todos/domain/todo";
import { failure, type Result, success } from "#src/shared/result";

export class InMemoryTodoRepository implements TodoRepository {
  private readonly todos = new Map<string, Todo>();

  async add({ todo }: { readonly todo: Todo }): Promise<void> {
    if (this.todos.has(todo.id)) {
      throw new Error(`Todo ${todo.id} already exists.`);
    }

    this.todos.set(todo.id, todo);
  }

  async update({
    todo,
  }: {
    readonly todo: Todo;
  }): Promise<Result<void, TodoConcurrentModificationError>> {
    if (this.todos.get(todo.id)?.version !== todo.version) {
      return failure({
        error: {
          code: TODO_CONCURRENT_MODIFICATION,
          message: "Todo was modified by another request.",
        },
      });
    }

    this.todos.set(todo.id, withNextVersion(todo));

    return success({ value: undefined });
  }

  async findById({ id }: { readonly id: string }): Promise<Todo | null> {
    return this.todos.get(id) ?? null;
  }

  async findAll({
    page,
  }: {
    readonly page: TodoPage;
  }): Promise<readonly Todo[]> {
    return [...this.todos.values()]
      .sort(mostRecentFirst)
      .slice(page.offset, page.offset + page.limit);
  }
}

function mostRecentFirst(left: Todo, right: Todo): number {
  const byCreationTime = right.createdAt.getTime() - left.createdAt.getTime();

  if (byCreationTime !== 0) {
    return byCreationTime;
  }

  if (left.id === right.id) {
    return 0;
  }

  return left.id < right.id ? 1 : -1;
}

function withNextVersion(todo: Todo): Todo {
  return Todo.restore({
    id: todo.id,
    title: todo.title,
    completed: todo.completed,
    createdAt: todo.createdAt,
    updatedAt: todo.updatedAt,
    version: todo.version + 1,
  });
}
