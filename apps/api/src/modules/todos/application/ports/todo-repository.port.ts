import type { Todo } from "../../domain/todo";

export type TodoPage = {
	readonly limit: number;
	readonly offset: number;
};

/**
 * Persistence port. The application layer only knows this contract; the
 * infrastructure layer provides an in-memory and a PostgreSQL implementation.
 */
export type TodoRepository = {
	/** Inserts the todo, or updates it when the id already exists (upsert). */
	save(params: { readonly todo: Todo }): Promise<void>;
	findById(params: { readonly id: string }): Promise<Todo | null>;
	/** Most recent first. */
	findAll(params: { readonly page: TodoPage }): Promise<readonly Todo[]>;
};

export const TODO_REPOSITORY = Symbol("TODO_REPOSITORY");
