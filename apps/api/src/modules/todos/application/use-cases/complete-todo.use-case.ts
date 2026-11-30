import { failure, type Result } from "../../../../shared/result";
import type { Todo, TodoError } from "../../domain/todo";
import type { TodoRepository } from "../ports/todo-repository.port";

export type CompleteTodoError =
	| TodoError
	| {
			readonly code: "TODO_NOT_FOUND";
			readonly message: string;
	  };

type CompleteTodoCommand = {
	readonly id: string;
};

export class CompleteTodoUseCase {
	constructor(
		private readonly todoRepository: TodoRepository,
		private readonly clock: () => Date = () => new Date(),
	) {}

	async execute({
		id,
	}: CompleteTodoCommand): Promise<Result<Todo, CompleteTodoError>> {
		const todo = await this.todoRepository.findById({ id });

		if (todo === null) {
			return failure({
				error: {
					code: "TODO_NOT_FOUND",
					message: "Todo not found.",
				},
			});
		}

		const result = todo.complete({ now: this.clock() });

		if (!result.success) {
			return result;
		}

		await this.todoRepository.save({ todo: result.value });

		return result;
	}
}
