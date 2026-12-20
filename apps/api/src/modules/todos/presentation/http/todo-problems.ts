import { HttpStatus } from "@nestjs/common";

import { TODO_CONCURRENT_MODIFICATION } from "#src/modules/todos/application/ports/todo-repository.port";
import {
  type CompleteTodoError,
  TODO_NOT_FOUND,
} from "#src/modules/todos/application/use-cases/complete-todo.use-case";
import { TODO_ALREADY_COMPLETED } from "#src/modules/todos/domain/todo";
import type { ProblemKind } from "#src/shared/presentation/problem-details";

type TodoProblem = ProblemKind & { readonly status: HttpStatus };

// RFC 9457: clients match on `type`, so a published type never changes.
export const todoProblems = {
  notFound: {
    type: "todo/not-found",
    title: "The todo does not exist.",
    status: HttpStatus.NOT_FOUND,
  },
  alreadyCompleted: {
    type: "todo/already-completed",
    title: "The todo is already completed.",
    status: HttpStatus.CONFLICT,
  },
  concurrentModification: {
    type: "todo/concurrent-modification",
    title: "The todo was modified by another request.",
    status: HttpStatus.CONFLICT,
  },
} as const satisfies Record<string, TodoProblem>;

export const todoProblemByCompleteTodoError = {
  [TODO_NOT_FOUND]: todoProblems.notFound,
  [TODO_ALREADY_COMPLETED]: todoProblems.alreadyCompleted,
  [TODO_CONCURRENT_MODIFICATION]: todoProblems.concurrentModification,
} as const satisfies Record<CompleteTodoError["code"], TodoProblem>;
