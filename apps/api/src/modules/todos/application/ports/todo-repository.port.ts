import type { Todo } from "#src/modules/todos/domain/todo";
import type { Result } from "#src/shared/result";

export const TODO_CONCURRENT_MODIFICATION = "TODO_CONCURRENT_MODIFICATION";

export type TodoConcurrentModificationError = {
  readonly code: typeof TODO_CONCURRENT_MODIFICATION;
  readonly message: string;
};

export type TodoPage = {
  readonly limit: number;
  readonly offset: number;
};

export type TodoRepository = {
  add(params: { readonly todo: Todo }): Promise<void>;
  /** Fails when the stored version is no longer the one the todo was read at. */
  update(params: {
    readonly todo: Todo;
  }): Promise<Result<void, TodoConcurrentModificationError>>;
  findById(params: { readonly id: string }): Promise<Todo | null>;
  /** Most recent first; equal creation times are ordered by id, descending. */
  findAll(params: { readonly page: TodoPage }): Promise<readonly Todo[]>;
};

export const TODO_REPOSITORY = Symbol("TODO_REPOSITORY");
