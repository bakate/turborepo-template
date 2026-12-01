import { Module } from "@nestjs/common";

import {
	DATABASE,
	type Database,
} from "../../shared/infrastructure/database/database.module";
import {
	TODO_REPOSITORY,
	type TodoRepository,
} from "./application/ports/todo-repository.port";
import { CompleteTodoUseCase } from "./application/use-cases/complete-todo.use-case";
import { CreateTodoUseCase } from "./application/use-cases/create-todo.use-case";
import { ListTodosUseCase } from "./application/use-cases/list-todos.use-case";
import { DrizzleTodoRepository } from "./infrastructure/persistence/drizzle-todo.repository";
import { InMemoryTodoRepository } from "./infrastructure/persistence/in-memory-todo.repository";
import { TodosController } from "./presentation/http/todos.controller";

@Module({
	controllers: [TodosController],
	providers: [
		{
			// The adapter is chosen once, at startup: use cases never know which
			// one they get (dependency inversion through the port).
			provide: TODO_REPOSITORY,
			inject: [DATABASE],
			useFactory: (database: Database | null): TodoRepository =>
				database === null
					? new InMemoryTodoRepository()
					: new DrizzleTodoRepository(database),
		},
		{
			provide: CreateTodoUseCase,
			inject: [TODO_REPOSITORY],
			useFactory: (todoRepository: TodoRepository) =>
				new CreateTodoUseCase(todoRepository),
		},
		{
			provide: ListTodosUseCase,
			inject: [TODO_REPOSITORY],
			useFactory: (todoRepository: TodoRepository) =>
				new ListTodosUseCase(todoRepository),
		},
		{
			provide: CompleteTodoUseCase,
			inject: [TODO_REPOSITORY],
			useFactory: (todoRepository: TodoRepository) =>
				new CompleteTodoUseCase(todoRepository),
		},
	],
})
export class TodosModule {}
