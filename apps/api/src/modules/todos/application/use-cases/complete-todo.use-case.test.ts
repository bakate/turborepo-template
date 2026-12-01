import { describe, expect, it } from "vitest";

import { Todo } from "../../domain/todo";
import { InMemoryTodoRepository } from "../../infrastructure/persistence/in-memory-todo.repository";
import { CompleteTodoUseCase } from "./complete-todo.use-case";

const todoId = "6f0dfd9f-6b6e-4918-9312-8c0f7f54631d";
const now = new Date("2026-02-01T09:00:00.000Z");

describe("CompleteTodoUseCase", () => {
	it("completes the todo and persists the change", async () => {
		const todoRepository = new InMemoryTodoRepository();
		await todoRepository.save({ todo: openTodo() });
		const useCase = new CompleteTodoUseCase(todoRepository, () => now);

		const result = await useCase.execute({ id: todoId });

		expect(result.success).toBe(true);
		const stored = await todoRepository.findById({ id: todoId });
		expect(stored?.completed).toBe(true);
		expect(stored?.updatedAt).toEqual(now);
	});

	it("returns TODO_NOT_FOUND for an unknown id", async () => {
		const useCase = new CompleteTodoUseCase(new InMemoryTodoRepository());

		const result = await useCase.execute({ id: todoId });

		expect(result).toEqual({
			success: false,
			error: { code: "TODO_NOT_FOUND", message: "Todo not found." },
		});
	});

	it("propagates the domain error when the todo is already completed", async () => {
		const todoRepository = new InMemoryTodoRepository();
		await todoRepository.save({ todo: openTodo() });
		const useCase = new CompleteTodoUseCase(todoRepository, () => now);

		await useCase.execute({ id: todoId });
		const result = await useCase.execute({ id: todoId });

		expect(result.success).toBe(false);
		expect(!result.success && result.error.code).toBe("TODO_ALREADY_COMPLETED");
	});
});

function openTodo(): Todo {
	return Todo.restore({
		id: todoId,
		title: "Prepare the interview",
		completed: false,
		createdAt: new Date("2026-01-31T09:00:00.000Z"),
		updatedAt: null,
	});
}
