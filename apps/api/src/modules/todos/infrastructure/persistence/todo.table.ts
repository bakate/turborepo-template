import {
  boolean,
  index,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { TODO_TITLE_MAX_LENGTH } from "#src/modules/todos/domain/todo-title";

export const todosTable = pgTable(
  "todos",
  {
    id: uuid("id").primaryKey(),
    title: varchar("title", { length: TODO_TITLE_MAX_LENGTH }).notNull(),
    completed: boolean("completed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
    version: integer("version").notNull().default(1),
  },
  (table) => [index("todos_created_at_idx").on(table.createdAt.desc())],
);

export type TodoRow = typeof todosTable.$inferSelect;
