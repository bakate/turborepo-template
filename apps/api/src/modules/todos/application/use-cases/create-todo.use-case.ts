import type { TodoRepository } from "#src/modules/todos/application/ports/todo-repository.port";
import { Todo } from "#src/modules/todos/domain/todo";
import type { TodoTitle } from "#src/modules/todos/domain/todo-title";
import type { Clock } from "#src/shared/application/ports/clock";
import type { IdGenerator } from "#src/shared/application/ports/id-generator";

export class CreateTodoUseCase {
  private readonly todoRepository: TodoRepository;
  private readonly clock: Clock;
  private readonly idGenerator: IdGenerator;

  constructor({
    todoRepository,
    clock,
    idGenerator,
  }: {
    readonly todoRepository: TodoRepository;
    readonly clock: Clock;
    readonly idGenerator: IdGenerator;
  }) {
    this.todoRepository = todoRepository;
    this.clock = clock;
    this.idGenerator = idGenerator;
  }

  async execute({ title }: { readonly title: TodoTitle }): Promise<Todo> {
    const todo = Todo.create({
      id: this.idGenerator.generate(),
      title,
      now: this.clock.now(),
    });

    await this.todoRepository.add({ todo });

    return todo;
  }
}
