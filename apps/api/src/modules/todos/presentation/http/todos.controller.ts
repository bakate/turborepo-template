import {
	BadRequestException,
	Body,
	ConflictException,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Inject,
	NotFoundException,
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
import { createApiErrorBody } from "../../../../shared/presentation/api-error";
import { ZodValidationPipe } from "../../../../shared/presentation/zod-validation.pipe";
import {
	type CompleteTodoError,
	CompleteTodoUseCase,
} from "../../application/use-cases/complete-todo.use-case";
import { CreateTodoUseCase } from "../../application/use-cases/create-todo.use-case";
import { ListTodosUseCase } from "../../application/use-cases/list-todos.use-case";
import {
	type CreateTodoRequest,
	createTodoRequestSchema,
} from "./create-todo.request";
import { type ListTodosQuery, listTodosQuerySchema } from "./list-todos.query";
import { todoIdParamSchema } from "./todo-id.param";
import {
	type CreateTodoResponseDto,
	type ListTodosResponseDto,
	type TodoEnvelopeResponseDto,
	toTodoResponseDto,
} from "./todo-response.dto";
import {
	apiErrorOpenApiSchema,
	createTodoBodyOpenApiSchema,
	createTodoResponseOpenApiSchema,
	listTodosResponseOpenApiSchema,
} from "./todos.openapi";

@ApiTags("Todos")
@Controller("todos")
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
		const result = await this.createTodoUseCase.execute({
			title: request.title,
		});

		if (!result.success) {
			throw new BadRequestException(
				createApiErrorBody({
					code: result.error.code,
					message: result.error.message,
				}),
			);
		}

		return {
			todo: toTodoResponseDto({ todo: result.value }),
		};
	}

	@Get()
	@ApiOperation({ summary: "List todos, most recent first" })
	@ApiQuery({
		name: "limit",
		required: false,
		schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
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
			throw toHttpException(result.error);
		}

		return {
			todo: toTodoResponseDto({ todo: result.value }),
		};
	}
}

/** Maps each business error to its HTTP status, in one explicit place. */
function toHttpException(error: CompleteTodoError): Error {
	const body = createApiErrorBody({ code: error.code, message: error.message });

	switch (error.code) {
		case "TODO_NOT_FOUND":
			return new NotFoundException(body);
		case "TODO_ALREADY_COMPLETED":
			return new ConflictException(body);
		case "INVALID_TODO_TITLE":
			return new BadRequestException(body);
	}
}
