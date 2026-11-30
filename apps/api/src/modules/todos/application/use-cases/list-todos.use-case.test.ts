import { describe, expect, it } from "vitest";

import { Todo } from "../../domain/todo";
import { InMemoryTodoRepository } from "../../infrastructure/persistence/in-memory-todo.repository";
import { ListTodosUseCase } from "./list-todos.use-case";

describe("ListTodosUseCase", () => {
	it("returns the most recent todos first, one page at a time", async () => {
		const todoRepository = new InMemoryTodoRepository();
		const listTodosUseCase = new ListTodosUseCase(todoRepository);

		for (const [index, title] of ["first", "second", "third"].entries()) {
			await todoRepository.save({
				todo: Todo.restore({
					id: `00000000-0000-4000-8000-00000000000${index}`,
					title,
					completed: false,
					createdAt: new Date(Date.UTC(2026, 0, index + 1)),
					updatedAt: null,
				}),
			});
		}

		const firstPage = await listTodosUseCase.execute({
			page: { limit: 2, offset: 0 },
		});
		const secondPage = await listTodosUseCase.execute({
			page: { limit: 2, offset: 2 },
		});

		expect(firstPage.map((todo) => todo.title)).toEqual(["third", "second"]);
		expect(secondPage.map((todo) => todo.title)).toEqual(["first"]);
	});
});
