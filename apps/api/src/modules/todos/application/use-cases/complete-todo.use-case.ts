import type { TodoRepository } from "#src/modules/todos/application/ports/todo-repository.port";
import type {
	Todo,
	TodoAlreadyCompletedError,
} from "#src/modules/todos/domain/todo";
import type { Clock } from "#src/shared/application/ports/clock";
import { failure, type Result } from "#src/shared/result";

export const TODO_NOT_FOUND = "TODO_NOT_FOUND";

export type CompleteTodoError =
	| TodoAlreadyCompletedError
	| {
			readonly code: typeof TODO_NOT_FOUND;
			readonly message: string;
	  };

export class CompleteTodoUseCase {
	private readonly todoRepository: TodoRepository;
	private readonly clock: Clock;

	constructor({
		todoRepository,
		clock,
	}: {
		readonly todoRepository: TodoRepository;
		readonly clock: Clock;
	}) {
		this.todoRepository = todoRepository;
		this.clock = clock;
	}

	async execute({
		id,
	}: {
		readonly id: string;
	}): Promise<Result<Todo, CompleteTodoError>> {
		const todo = await this.todoRepository.findById({ id });

		if (todo === null) {
			return failure({
				error: { code: TODO_NOT_FOUND, message: "Todo not found." },
			});
		}

		const result = todo.complete({ now: this.clock.now() });

		if (!result.success) {
			return result;
		}

		await this.todoRepository.save({ todo: result.value });

		return result;
	}
}
