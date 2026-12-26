import { faker } from "@faker-js/faker";
import { describe, expect, it } from "vitest";

import { todoSchema } from "./todo";

describe("Todo schema", () => {
  it("Given a valid todo, when it is parsed, then its title is kept", () => {
    const todoTitle = faker.lorem.words({ min: 2, max: 5 });
    const validTodo = {
      id: faker.string.uuid(),
      title: todoTitle,
      completed: false,
      createdAt: faker.date.recent().toISOString(),
      updatedAt: null,
    };

    const result = todoSchema.safeParse(validTodo);

    expect(result.data?.title).toBe(todoTitle);
  });

  it("Given an invalid id and an empty title, when the todo is parsed, then it is refused", () => {
    const invalidTodo = {
      id: "not-a-uuid",
      title: "",
    };

    const result = todoSchema.safeParse(invalidTodo);

    expect(result.success).toBe(false);
  });
});
