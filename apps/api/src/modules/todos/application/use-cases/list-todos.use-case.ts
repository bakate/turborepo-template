import type {
  TodoPage,
  TodoRepository,
} from "#src/modules/todos/application/ports/todo-repository.port";
import type { Todo } from "#src/modules/todos/domain/todo";

export class ListTodosUseCase {
  private readonly todoRepository: TodoRepository;

  constructor({
    todoRepository,
  }: {
    readonly todoRepository: TodoRepository;
  }) {
    this.todoRepository = todoRepository;
  }

  async execute({
    page,
  }: {
    readonly page: TodoPage;
  }): Promise<readonly Todo[]> {
    return this.todoRepository.findAll({ page });
  }
}
