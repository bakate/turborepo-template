import { describe, expect, it } from "vitest";

import { Todo } from "./todo";

describe("Todo", () => {
	it("creates a todo with normalized title", async () => {
		const { faker } = await import("@faker-js/faker");
		const now = faker.date.recent();
		const todoId = faker.string.uuid();
		const todoTitle = faker.lorem.words({ min: 2, max: 5 });
		const result = Todo.create({
			id: todoId,
			title: `  ${todoTitle}  `,
			now,
		});

		expect(result.success).toBe(true);

		if (!result.success) {
			return;
		}

		expect(result.value.id).toBe(todoId);
		expect(result.value.title).toBe(todoTitle);
		expect(result.value.completed).toBe(false);
		expect(result.value.createdAt).toEqual(now);
		expect(result.value.updatedAt).toBeNull();
	});

	it("rejects an empty title", async () => {
		const { faker } = await import("@faker-js/faker");
		const result = Todo.create({
			id: faker.string.uuid(),
			title: "   ",
			now: faker.date.recent(),
		});

		expect(result).toEqual({
			success: false,
			error: {
				code: "INVALID_TODO_TITLE",
				message: "Todo title cannot be empty.",
			},
		});
	});

	it("completes an open todo without mutating the original", () => {
		const createdAt = new Date("2026-01-01T10:00:00.000Z");
		const completedAt = new Date("2026-01-02T10:00:00.000Z");
		const todo = Todo.restore({
			id: "6f0dfd9f-6b6e-4918-9312-8c0f7f54631d",
			title: "Write tests",
			completed: false,
			createdAt,
			updatedAt: null,
		});

		const result = todo.complete({ now: completedAt });

		expect(result.success).toBe(true);

		if (!result.success) {
			return;
		}

		expect(result.value.completed).toBe(true);
		expect(result.value.updatedAt).toEqual(completedAt);
		expect(todo.completed).toBe(false);
	});

	it("refuses to complete a todo twice", () => {
		const todo = Todo.restore({
			id: "6f0dfd9f-6b6e-4918-9312-8c0f7f54631d",
			title: "Write tests",
			completed: true,
			createdAt: new Date("2026-01-01T10:00:00.000Z"),
			updatedAt: new Date("2026-01-02T10:00:00.000Z"),
		});

		expect(todo.complete({ now: new Date() })).toEqual({
			success: false,
			error: {
				code: "TODO_ALREADY_COMPLETED",
				message: "Todo is already completed.",
			},
		});
	});
});
