import {
	boolean,
	index,
	pgTable,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

export const todosTable = pgTable(
	"todos",
	{
		id: uuid("id").primaryKey(),
		title: varchar("title", { length: 120 }).notNull(),
		completed: boolean("completed").notNull().default(false),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }),
	},
	(table) => [
		// The list endpoint sorts by created_at DESC: without this index,
		// PostgreSQL sorts the whole table on every page.
		index("todos_created_at_idx").on(table.createdAt.desc()),
	],
);

export type TodoRow = typeof todosTable.$inferSelect;
