import { z } from "zod";

import { todoTitleSchema } from "#src/modules/todos/domain/todo-title";

export const createTodoRequestSchema = z.object({
  title: todoTitleSchema,
});

export type CreateTodoRequest = z.infer<typeof createTodoRequestSchema>;
