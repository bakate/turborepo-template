import { z } from "zod";

export const TODOS_PAGE_SIZE_MAX = 100;

export const listTodosQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(TODOS_PAGE_SIZE_MAX).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type ListTodosQuery = z.infer<typeof listTodosQuerySchema>;
