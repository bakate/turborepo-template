import { Module } from "@nestjs/common";

import {
  TODO_REPOSITORY,
  type TodoRepository,
} from "#src/modules/todos/application/ports/todo-repository.port";
import { CompleteTodoUseCase } from "#src/modules/todos/application/use-cases/complete-todo.use-case";
import { CreateTodoUseCase } from "#src/modules/todos/application/use-cases/create-todo.use-case";
import { ListTodosUseCase } from "#src/modules/todos/application/use-cases/list-todos.use-case";
import { DrizzleTodoRepository } from "#src/modules/todos/infrastructure/persistence/drizzle-todo.repository";
import { InMemoryTodoRepository } from "#src/modules/todos/infrastructure/persistence/in-memory-todo.repository";
import { TodosController } from "#src/modules/todos/presentation/http/todos.controller";
import { CLOCK, type Clock } from "#src/shared/application/ports/clock";
import {
  ID_GENERATOR,
  type IdGenerator,
} from "#src/shared/application/ports/id-generator";
import {
  DATABASE,
  type Database,
} from "#src/shared/infrastructure/database/database.module";

@Module({
  controllers: [TodosController],
  providers: [
    {
      provide: TODO_REPOSITORY,
      inject: [DATABASE],
      useFactory: (database: Database | null): TodoRepository =>
        database === null
          ? new InMemoryTodoRepository()
          : new DrizzleTodoRepository(database),
    },
    {
      provide: CreateTodoUseCase,
      inject: [TODO_REPOSITORY, CLOCK, ID_GENERATOR],
      useFactory: (
        todoRepository: TodoRepository,
        clock: Clock,
        idGenerator: IdGenerator,
      ) => new CreateTodoUseCase({ todoRepository, clock, idGenerator }),
    },
    {
      provide: ListTodosUseCase,
      inject: [TODO_REPOSITORY],
      useFactory: (todoRepository: TodoRepository) =>
        new ListTodosUseCase({ todoRepository }),
    },
    {
      provide: CompleteTodoUseCase,
      inject: [TODO_REPOSITORY, CLOCK],
      useFactory: (todoRepository: TodoRepository, clock: Clock) =>
        new CompleteTodoUseCase({ todoRepository, clock }),
    },
  ],
})
export class TodosModule {}
