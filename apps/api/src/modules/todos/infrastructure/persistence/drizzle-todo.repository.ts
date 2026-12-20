import { and, desc, eq, sql } from "drizzle-orm";
import {
  TODO_CONCURRENT_MODIFICATION,
  type TodoConcurrentModificationError,
  type TodoPage,
  type TodoRepository,
} from "#src/modules/todos/application/ports/todo-repository.port";
import { Todo } from "#src/modules/todos/domain/todo";
import { todoTitleSchema } from "#src/modules/todos/domain/todo-title";
import type { Database } from "#src/shared/infrastructure/database/database.module";
import { failure, type Result, success } from "#src/shared/result";
import { type TodoRow, todosTable } from "./todo.table";

export class DrizzleTodoRepository implements TodoRepository {
  constructor(private readonly database: Database) {}

  async add({ todo }: { readonly todo: Todo }): Promise<void> {
    await this.database.insert(todosTable).values(toRow(todo));
  }

  async update({
    todo,
  }: {
    readonly todo: Todo;
  }): Promise<Result<void, TodoConcurrentModificationError>> {
    const updated = await this.database
      .update(todosTable)
      .set({
        title: todo.title,
        completed: todo.completed,
        updatedAt: todo.updatedAt,
        version: sql`${todosTable.version} + 1`,
      })
      .where(
        and(eq(todosTable.id, todo.id), eq(todosTable.version, todo.version)),
      )
      .returning({ id: todosTable.id });

    if (updated.length === 0) {
      return failure({
        error: {
          code: TODO_CONCURRENT_MODIFICATION,
          message: "Todo was modified by another request.",
        },
      });
    }

    return success({ value: undefined });
  }

  async findById({ id }: { readonly id: string }): Promise<Todo | null> {
    const [row] = await this.database
      .select()
      .from(todosTable)
      .where(eq(todosTable.id, id))
      .limit(1);

    return row === undefined ? null : toDomain(row);
  }

  async findAll({
    page,
  }: {
    readonly page: TodoPage;
  }): Promise<readonly Todo[]> {
    const rows = await this.database
      .select()
      .from(todosTable)
      .orderBy(desc(todosTable.createdAt), desc(todosTable.id))
      .limit(page.limit)
      .offset(page.offset);

    return rows.map(toDomain);
  }
}

function toRow(todo: Todo): TodoRow {
  return {
    id: todo.id,
    title: todo.title,
    completed: todo.completed,
    createdAt: todo.createdAt,
    updatedAt: todo.updatedAt,
    version: todo.version,
  };
}

function toDomain(row: TodoRow): Todo {
  return Todo.restore({
    id: row.id,
    title: todoTitleSchema.parse(row.title),
    completed: row.completed,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    version: row.version,
  });
}
