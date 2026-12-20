import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from "@nestjs/swagger";
import { CompleteTodoUseCase } from "#src/modules/todos/application/use-cases/complete-todo.use-case";
import { CreateTodoUseCase } from "#src/modules/todos/application/use-cases/create-todo.use-case";
import { ListTodosUseCase } from "#src/modules/todos/application/use-cases/list-todos.use-case";
import {
  PROBLEM_JSON_MEDIA_TYPE,
  ProblemDetailsException,
  problemDetailsOpenApiSchema,
  validationProblemOpenApiSchema,
} from "#src/shared/presentation/problem-details";
import { ZodValidationPipe } from "#src/shared/presentation/zod-validation.pipe";
import {
  type CreateTodoRequest,
  createTodoRequestSchema,
} from "./create-todo.request";
import {
  type ListTodosQuery,
  listTodosQuerySchema,
  TODOS_PAGE_SIZE_MAX,
} from "./list-todos.query";
import { todoIdParamSchema } from "./todo-id.param";
import { todoProblemByCompleteTodoError, todoProblems } from "./todo-problems";
import {
  type CreateTodoResponseDto,
  type ListTodosResponseDto,
  type TodoEnvelopeResponseDto,
  toTodoResponseDto,
} from "./todo-response.dto";
import { TODOS_CONTROLLER_PATH } from "./todo-routes";
import {
  createTodoBodyOpenApiSchema,
  createTodoResponseOpenApiSchema,
  listTodosResponseOpenApiSchema,
} from "./todos.openapi";

const validationProblemContent = {
  [PROBLEM_JSON_MEDIA_TYPE]: { schema: validationProblemOpenApiSchema },
};

@ApiTags("Todos")
@Controller(TODOS_CONTROLLER_PATH)
export class TodosController {
  constructor(
    @Inject(CreateTodoUseCase)
    private readonly createTodoUseCase: CreateTodoUseCase,
    @Inject(ListTodosUseCase)
    private readonly listTodosUseCase: ListTodosUseCase,
    @Inject(CompleteTodoUseCase)
    private readonly completeTodoUseCase: CompleteTodoUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: "Create a todo" })
  @ApiBody({ schema: createTodoBodyOpenApiSchema })
  @ApiCreatedResponse({
    description: "Todo created.",
    schema: createTodoResponseOpenApiSchema,
  })
  @ApiBadRequestResponse({
    description: "The request body is invalid.",
    content: validationProblemContent,
  })
  async create(
    @Body(new ZodValidationPipe(createTodoRequestSchema))
    request: CreateTodoRequest,
  ): Promise<CreateTodoResponseDto> {
    const todo = await this.createTodoUseCase.execute({
      title: request.title,
    });

    return { todo: toTodoResponseDto({ todo }) };
  }

  @Get()
  @ApiOperation({ summary: "List todos, most recent first" })
  @ApiQuery({
    name: "limit",
    required: false,
    schema: {
      type: "integer",
      minimum: 1,
      maximum: TODOS_PAGE_SIZE_MAX,
      default: 20,
    },
  })
  @ApiQuery({
    name: "offset",
    required: false,
    schema: { type: "integer", minimum: 0, default: 0 },
  })
  @ApiOkResponse({
    description: "Todos returned.",
    schema: listTodosResponseOpenApiSchema,
  })
  @ApiBadRequestResponse({
    description: "The pagination parameters are invalid.",
    content: validationProblemContent,
  })
  async list(
    @Query(new ZodValidationPipe(listTodosQuerySchema))
    query: ListTodosQuery,
  ): Promise<ListTodosResponseDto> {
    const todos = await this.listTodosUseCase.execute({ page: query });

    return {
      todos: todos.map((todo) => toTodoResponseDto({ todo })),
    };
  }

  @Patch(":id/complete")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Mark a todo as completed" })
  @ApiParam({ name: "id", schema: { type: "string", format: "uuid" } })
  @ApiOkResponse({
    description: "Todo completed.",
    schema: createTodoResponseOpenApiSchema,
  })
  @ApiBadRequestResponse({
    description: "The id is not a UUID.",
    content: validationProblemContent,
  })
  @ApiNotFoundResponse({
    description: "No todo has this id.",
    content: {
      [PROBLEM_JSON_MEDIA_TYPE]: {
        schema: problemDetailsOpenApiSchema({
          types: [todoProblems.notFound.type],
          status: HttpStatus.NOT_FOUND,
        }),
      },
    },
  })
  @ApiConflictResponse({
    description:
      "The todo is already completed, or another request changed it first.",
    content: {
      [PROBLEM_JSON_MEDIA_TYPE]: {
        schema: problemDetailsOpenApiSchema({
          types: [
            todoProblems.alreadyCompleted.type,
            todoProblems.concurrentModification.type,
          ],
          status: HttpStatus.CONFLICT,
        }),
      },
    },
  })
  async complete(
    @Param("id", new ZodValidationPipe(todoIdParamSchema)) id: string,
  ): Promise<TodoEnvelopeResponseDto> {
    const result = await this.completeTodoUseCase.execute({ id });

    if (!result.success) {
      throw new ProblemDetailsException({
        ...todoProblemByCompleteTodoError[result.error.code],
        detail: result.error.message,
      });
    }

    return {
      todo: toTodoResponseDto({ todo: result.value }),
    };
  }
}
