import type {
	TodoPage,
	TodoRepository,
} from "../../application/ports/todo-repository.port";
import type { Todo } from "../../domain/todo";

export class InMemoryTodoRepository implements TodoRepository {
	private readonly todos = new Map<string, Todo>();

	async save({ todo }: { readonly todo: Todo }): Promise<void> {
		this.todos.set(todo.id, todo);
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
			.sort(
				(left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
			)
			.slice(page.offset, page.offset + page.limit);
	}
}
