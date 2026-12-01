import type {
	TodoPage,
	TodoRepository,
} from "#src/modules/todos/application/ports/todo-repository.port";
import type { Todo } from "#src/modules/todos/domain/todo";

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
