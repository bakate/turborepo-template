import { desc, eq } from "drizzle-orm";
import type {
	TodoPage,
	TodoRepository,
} from "#src/modules/todos/application/ports/todo-repository.port";
import { Todo } from "#src/modules/todos/domain/todo";
import { todoTitleSchema } from "#src/modules/todos/domain/todo-title";
import type { Database } from "#src/shared/infrastructure/database/database.module";
import { type TodoRow, todosTable } from "./todo.table";

export class DrizzleTodoRepository implements TodoRepository {
	constructor(private readonly database: Database) {}

	async save({ todo }: { readonly todo: Todo }): Promise<void> {
		const row = toRow(todo);

		await this.database
			.insert(todosTable)
			.values(row)
			.onConflictDoUpdate({
				target: todosTable.id,
				set: {
					title: row.title,
					completed: row.completed,
					updatedAt: row.updatedAt,
				},
			});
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
	};
}

function toDomain(row: TodoRow): Todo {
	return Todo.restore({
		id: row.id,
		title: todoTitleSchema.parse(row.title),
		completed: row.completed,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
	});
}
