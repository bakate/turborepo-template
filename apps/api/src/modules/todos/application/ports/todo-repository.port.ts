import type { Todo } from "#src/modules/todos/domain/todo";

export type TodoPage = {
	readonly limit: number;
	readonly offset: number;
};

export type TodoRepository = {
	/** Upsert: inserts a new todo, or overwrites the stored one with the same id. */
	save(params: { readonly todo: Todo }): Promise<void>;
	findById(params: { readonly id: string }): Promise<Todo | null>;
	/** Most recent first; equal creation times are ordered by id, descending. */
	findAll(params: { readonly page: TodoPage }): Promise<readonly Todo[]>;
};

export const TODO_REPOSITORY = Symbol("TODO_REPOSITORY");
