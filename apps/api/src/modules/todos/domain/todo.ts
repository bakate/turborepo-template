import { failure, type Result, success } from "#src/shared/result";
import type { TodoTitle } from "./todo-title";

export const TODO_ALREADY_COMPLETED = "TODO_ALREADY_COMPLETED";

export type TodoAlreadyCompletedError = {
  readonly code: typeof TODO_ALREADY_COMPLETED;
  readonly message: string;
};

export type TodoProperties = {
  readonly id: string;
  readonly title: TodoTitle;
  readonly completed: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date | null;
  /** The stored version this todo was read at; only a repository moves it. */
  readonly version: number;
};

export class Todo {
  private constructor(private readonly properties: TodoProperties) {}

  static create({
    id,
    title,
    now,
  }: {
    readonly id: string;
    readonly title: TodoTitle;
    readonly now: Date;
  }): Todo {
    return new Todo({
      id,
      title,
      completed: false,
      createdAt: now,
      updatedAt: null,
      version: 1,
    });
  }

  static restore(properties: TodoProperties): Todo {
    return new Todo({ ...properties });
  }

  complete({
    now,
  }: {
    readonly now: Date;
  }): Result<Todo, TodoAlreadyCompletedError> {
    if (this.properties.completed) {
      return failure({
        error: {
          code: TODO_ALREADY_COMPLETED,
          message: "Todo is already completed.",
        },
      });
    }

    return success({
      value: new Todo({
        ...this.properties,
        completed: true,
        updatedAt: now,
      }),
    });
  }

  get id(): string {
    return this.properties.id;
  }

  get title(): TodoTitle {
    return this.properties.title;
  }

  get completed(): boolean {
    return this.properties.completed;
  }

  get createdAt(): Date {
    return new Date(this.properties.createdAt);
  }

  get updatedAt(): Date | null {
    const { updatedAt } = this.properties;

    return updatedAt === null ? null : new Date(updatedAt);
  }

  get version(): number {
    return this.properties.version;
  }
}
