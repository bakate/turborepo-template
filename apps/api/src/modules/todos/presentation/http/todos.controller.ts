import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpException,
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
import {
	type CompleteTodoError,
	CompleteTodoUseCase,
	TODO_NOT_FOUND,
} from "#src/modules/todos/application/use-cases/complete-todo.use-case";
import { CreateTodoUseCase } from "#src/modules/todos/application/use-cases/create-todo.use-case";
import { ListTodosUseCase } from "#src/modules/todos/application/use-cases/list-todos.use-case";
import { TODO_ALREADY_COMPLETED } from "#src/modules/todos/domain/todo";
import { createApiErrorBody } from "#src/shared/presentation/api-error";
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
import {
	type CreateTodoResponseDto,
	type ListTodosResponseDto,
	type TodoEnvelopeResponseDto,
	toTodoResponseDto,
} from "./todo-response.dto";
import { TODOS_CONTROLLER_PATH } from "./todo-routes";
import {
	apiErrorOpenApiSchema,
	createTodoBodyOpenApiSchema,
	createTodoResponseOpenApiSchema,
	listTodosResponseOpenApiSchema,
} from "./todos.openapi";

const httpStatusByCompleteTodoError = {
	[TODO_NOT_FOUND]: HttpStatus.NOT_FOUND,
	[TODO_ALREADY_COMPLETED]: HttpStatus.CONFLICT,
} as const satisfies Record<CompleteTodoError["code"], HttpStatus>;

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
		schema: apiErrorOpenApiSchema,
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
		schema: apiErrorOpenApiSchema,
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
	@ApiNotFoundResponse({
		description: "No todo has this id.",
		schema: apiErrorOpenApiSchema,
	})
	@ApiConflictResponse({
		description: "The todo is already completed.",
		schema: apiErrorOpenApiSchema,
	})
	async complete(
		@Param("id", new ZodValidationPipe(todoIdParamSchema)) id: string,
	): Promise<TodoEnvelopeResponseDto> {
		const result = await this.completeTodoUseCase.execute({ id });

		if (!result.success) {
			throw new HttpException(
				createApiErrorBody({
					code: result.error.code,
					message: result.error.message,
				}),
				httpStatusByCompleteTodoError[result.error.code],
			);
		}

		return {
			todo: toTodoResponseDto({ todo: result.value }),
		};
	}
}
