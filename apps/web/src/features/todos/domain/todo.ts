import { z } from "zod";

const todoIdSchema = z.uuid().brand<"TodoId">();

export const todoSchema = z.object({
  id: todoIdSchema,
  title: z.string().min(1),
  completed: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date().nullable(),
});

export type TodoId = z.infer<typeof todoIdSchema>;
export type Todo = z.infer<typeof todoSchema>;
