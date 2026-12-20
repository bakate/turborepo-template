import { z } from "zod";

export const TODO_TITLE_MAX_LENGTH = 120;

export const todoTitleSchema = z
  .string()
  .trim()
  .min(1)
  .max(TODO_TITLE_MAX_LENGTH)
  .brand<"TodoTitle">();

export type TodoTitle = z.infer<typeof todoTitleSchema>;
