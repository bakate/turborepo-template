import type { Todo } from "../../domain/todo";
import type { TodoPage, TodoRepository } from "../ports/todo-repository.port";

type ListTodosQuery = {
	readonly page: TodoPage;
};

export class ListTodosUseCase {
	constructor(private readonly todoRepository: TodoRepository) {}

	async execute({ page }: ListTodosQuery): Promise<readonly Todo[]> {
		return this.todoRepository.findAll({ page });
	}
}
