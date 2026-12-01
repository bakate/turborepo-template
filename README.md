# Turborepo Template

A modern full-stack Turborepo template with a production-ready Nest.js API
(PostgreSQL, migrations, structured logs, health checks, e2e tests), a
React/Vite frontend with feature-local client models and XState application
machines, and a strict TypeScript/Biome toolchain.

Maintained by [Bakate](https://github.com/bakate/turborepo-template).

## Stack

- **Monorepo**: Turborepo + pnpm workspaces
- **Backend**: Nest.js, DDD, hexagonal architecture, Zod validation, Scalar docs
- **Database**: PostgreSQL, Drizzle ORM, SQL migrations (drizzle-kit)
- **Observability**: pino structured logs, request id propagation, health checks
- **Frontend**: React, Vite, Mantine
- **Application state**: XState machines colocated with frontend features
- **Client models**: Feature-local TypeScript models with Zod validation
- **Quality**: Biome, Vitest, strict TypeScript, Husky, Commitlint, lint-staged

## Requirements

- Node.js `>=22.14`
- pnpm `>=11`
- Docker (optional: only for the PostgreSQL database)

## Quick Start

```sh
pnpm install
pnpm dev          # in-memory repositories, no Docker needed
```

With PostgreSQL:

```sh
cp apps/api/.env.example apps/api/.env   # secrets only
pnpm db:up        # PostgreSQL 18 in Docker (creates app and app_test databases)
pnpm db:migrate   # apply SQL migrations
PERSISTENCE=postgres pnpm dev
```

`PERSISTENCE` picks the repository adapter explicitly: `memory` (default in
development and test) or `postgres`. Production refuses to start unless it is
`postgres` with a `DATABASE_URL`.

Upgrading from the PostgreSQL 17 volume? Its data directory is not compatible
with PostgreSQL 18: run `docker compose down -v` (local data is lost), then
`pnpm db:up` and `pnpm db:migrate` again.

Default local URLs:

- API: `http://localhost:3000/api`
- API docs: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/docs/openapi.json`
- Web: `http://localhost:5173`

## Scripts

| Command | Description |
| :-- | :-- |
| `pnpm dev` | Start development tasks through Turborepo |
| `pnpm build` | Build/typecheck all buildable apps and packages |
| `pnpm test` | Run unit tests across the monorepo |
| `pnpm test:e2e` | Boot the API and test it over HTTP (in-memory, or PostgreSQL when `TEST_DATABASE_URL` is set) |
| `pnpm db:up` / `pnpm db:down` | Start / stop PostgreSQL (docker-compose) |
| `pnpm db:generate` | Generate a SQL migration from the Drizzle schema |
| `pnpm db:migrate` | Apply pending migrations to `DATABASE_URL` |
| `pnpm test:coverage` | Run tests with coverage where configured |
| `pnpm check` | Run Biome checks and write safe fixes |
| `pnpm generate:api` | Generate OpenAPI JSON and frontend API types |
| `pnpm check:api-contract` | Fail when committed API artifacts are stale |
| `pnpm format` | Run Biome formatting |
| `pnpm lint` | Run Biome linting |
| `pnpm clean` | Remove local build/cache artifacts per workspace |

Recommended validation before committing:

```sh
pnpm check
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

## Workspace Layout

```txt
apps/
  api/        Nest.js HTTP API
  web/        React + Vite frontend

tooling/
  biome-config/    Shared Biome configuration
  typescript/      Shared TypeScript configurations
  openapi-codegen/ Isolated OpenAPI type-generation tooling

docker-compose.yml PostgreSQL for local development and e2e tests
```

## Backend Architecture

The API lives in `apps/api` and uses a light DDD + hexagonal structure per
module.

```txt
apps/api/src/modules/todos/
  domain/          Entity and business rules
  application/     Use cases and ports
  infrastructure/  Technical adapters, repositories, providers
  presentation/    HTTP controllers, request DTOs, OpenAPI schemas

apps/api/src/shared/
  infrastructure/database/  pg pool, Drizzle client, schema index, migrator
  infrastructure/logging/   pino logger and request id
  presentation/             error shape, exception filter, Zod pipe, docs
```

Request flow:

```txt
HTTP -> Zod pipe -> Controller -> Use case -> Domain entity
                                     |
                              TodoRepository (port)
                                /              \
              DrizzleTodoRepository      InMemoryTodoRepository
                 (PostgreSQL)          (PERSISTENCE=memory, unit tests)
```

Rules:

- `domain` contains business rules and has no Nest dependency.
- `application` contains plain TypeScript use cases and ports, with no Nest
  dependency or decorators.
- `infrastructure` implements ports.
- `presentation` maps HTTP requests/responses to application use cases.
- Controllers stay thin. They validate input, call use cases, and map errors.

The API currently includes:

- Helmet security headers
- Rate limiting with `@nestjs/throttler`
- Zod request validation (body, query and path params)
- Every error is an RFC 9457 `application/problem+json` with a stable `type`
  to match on (`request/invalid`, `todo/already-completed`...). Invalid input
  lists each field in `errors[]` (`in`, `pointer`, `code`, `params`); business
  errors map to their problem in one lookup table per controller; unexpected
  5xx are logged with their stack trace, never leaked to the client
- Optimistic locking: a `version` column makes two concurrent updates of the
  same todo end in one success and one `409 todo/concurrent-modification`
- Environment validation at startup (fails fast). Secrets come from the
  environment only; settings have defaults in code. Production requires
  `PERSISTENCE=postgres` and a `DATABASE_URL`
- PostgreSQL through Drizzle, versioned SQL migrations, connection pool closed
  on shutdown (`SIGTERM`)
- Structured JSON logs (pino, pretty in development) with an `X-Request-Id`
  read from the caller or generated, returned in the response and attached to
  every log line
- `GET /api/health/live` (liveness) and `GET /api/health` (readiness, checks the
  database, `503` when it is down)
- Pagination (`limit`, `offset`) backed by an index on `created_at`
- Scalar API documentation

Example endpoints:

| Method | Path | Result |
| :-- | :-- | :-- |
| `POST` | `/api/todos` | `201`, or `400 VALIDATION_FAILED` |
| `GET` | `/api/todos?limit=20&offset=0` | `200`, most recent first |
| `PATCH` | `/api/todos/:id/complete` | `200`, `404 todo/not-found`, `409 todo/already-completed` or `todo/concurrent-modification` |
| `GET` | `/api/health` | `200 {"status":"ok","database":"up"}` or `503` |

### Adding a feature module

1. `domain/`: entity with factory (`create`), rehydration (`restore`) and
   behaviour methods returning a `Result` instead of throwing. A concept a
   primitive would blur gets a branded Zod schema (`todoTitleSchema`).
2. `application/`: a port (`XRepository` type + injection token) and one class
   per use case, plain TypeScript, taking its dependencies as one object. Time
   and ids come from the shared `Clock` and `IdGenerator` ports.
3. `infrastructure/`: a Drizzle table (`x.table.ts`, exported from
   `shared/infrastructure/database/schema.ts`), a Drizzle repository and an
   in-memory one.
4. `presentation/`: Zod schemas, controller, an error-to-status lookup table
   (`satisfies Record<ErrorCode, HttpStatus>`), OpenAPI.
5. `pnpm db:generate --name add_x && pnpm db:migrate`, then
   `pnpm generate:api`.
6. `Given …, when …, then …` scenarios through the module's
   `test/create-system-under-test.ts` (use cases, in-memory repository, fixed
   clock), and HTTP scenarios through `apps/api/test/create-system-under-test.ts`.
7. Imports that leave their directory go through `#src/*`, never `../`.

## Database

- Schema in TypeScript (`*.table.ts`), migrations in SQL in `apps/api/drizzle`
  (reviewed and committed like code).
- `pnpm db:generate --name <change>` diffs the schema and writes a migration;
  `pnpm db:migrate` applies it. In production, run
  `pnpm --filter api db:migrate:prod` (compiled, no dev dependency) as a
  release step before starting the new version.
- Repositories map rows to domain entities (`Todo.restore`): Drizzle types
  never leave the infrastructure layer.
- `add` inserts; `update` runs `UPDATE ... WHERE id = $1 AND version = $2`
  and bumps the version, so a stale write fails instead of overwriting.

Error response shape:

```json
{
  "type": "request/invalid",
  "title": "The request is invalid.",
  "status": 400,
  "detail": "One or more fields are invalid.",
  "errors": [
    { "in": "body", "pointer": "/title", "code": "too_long", "params": { "maximum": 120 } }
  ]
}
```

Field codes: `required`, `invalid_type`, `too_short`, `too_long`,
`too_small`, `too_large`, `invalid_format`, `invalid_value`,
`unrecognized_key`, `invalid`. Clients translate `code` and `params` into
their own message; `title` and `detail` are English, for debugging.

Secrets, read from the environment only (`apps/api/.env` locally, the
platform's secret store in production), with no default:

| Variable | Description |
| :-- | :-- |
| `DATABASE_URL` | PostgreSQL URL, required when `PERSISTENCE=postgres` |
| `TEST_DATABASE_URL` | Database used by `pnpm test:e2e` (tables are truncated) |

Settings, with defaults in `apps/api/src/config/app.config.ts`; set one only
when a deployment needs another value:

| Variable | Default | Description |
| :-- | :-- | :-- |
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `3000` | API HTTP port |
| `LOG_LEVEL` | `info` | pino level (`debug`, `info`, `warn`, `silent`...) |
| `PERSISTENCE` | `memory` | `memory` or `postgres` (required in production) |
| `DATABASE_POOL_MAX` | `10` | Max connections in the pg pool |
| `CORS_ORIGIN` | unset | Allowed CORS origin |
| `API_RATE_LIMIT_TTL_MS` | `60000` | Rate-limit window in milliseconds |
| `API_RATE_LIMIT_LIMIT` | `100` | Max requests per rate-limit window |

## Frontend Architecture

The frontend lives in `apps/web`. React stays mostly responsible for UI
composition. Frontend workflows are colocated with the feature that owns them.

```txt
apps/web/src/
  features/
    todos/
      application/  Framework-agnostic XState machines and ports
      infrastructure/ Browser adapters and HTTP gateways
      model/        Client models and runtime response validation
      *.ts          React hooks that connect UI to application machines
  main.tsx         App composition
```

The Vite dev server proxies `/api` to `http://localhost:3000`, so the web app can
call API routes through relative URLs.

## API Contract Generation

The API owns the HTTP contract. `pnpm generate:api` creates:

- `apps/api/openapi/openapi.json` directly from the Nest application
- `apps/web/src/generated/api/types.gen.ts` from that local OpenAPI document

The generated types are consumed directly by the feature HTTP gateway. Runtime
responses still pass through the feature Zod parser because generated TypeScript
types do not validate untrusted JSON.

The code generator is isolated in `tooling/openapi-codegen` with TypeScript 6.
This prevents its compiler-API dependency from forcing the TypeScript 7
applications to downgrade. Generated files must not be edited manually.

## Frontend Models

`apps/web/src/features/todos/model` contains the client representation of todos
and the Zod parsing used at HTTP boundaries. It is intentionally separate from
the backend domain entity.

Example responsibilities:

- Branded identifiers
- Entity/value object validation
- Runtime validation for remote data
- Client-model tests

Do not import React, Nest, HTTP clients, browser APIs, or database clients into
the model.

## Frontend Application Layer

`apps/web/src/features/todos/application` contains the framework-agnostic
workflows owned by the todos frontend feature. It currently uses XState machines
for todo flows.

The React hooks import their machines directly from the feature:

```ts
import { createTodoMachine } from "./application/machines/create-todo.machine";
import { todoListMachine } from "./application/machines/todo-list.machine";
```

The machines and ports remain independent from React and browser APIs. Avoid
barrel files such as `index.ts`; use explicit module imports.

### Gateways

A gateway is an application port. It describes what the application needs from
the outside world without knowing how it is implemented.

```txt
XState machine
  -> TodoGateway port
    -> TodoHttpGateway adapter in apps/web
```

Example:

- `TodoGateway`: application contract
- `TodoHttpGateway`: browser HTTP implementation using `fetch`

This keeps workflows reusable if the UI changes from React to another frontend
framework.

## Testing

Use Vitest for unit tests. Use `@faker-js/faker` for generated test data, but keep
assertions deterministic by storing generated values in local constants.

Good pattern:

```ts
const todoTitle = faker.lorem.words({ min: 2, max: 5 });

expect(result.value.title).toBe(todoTitle);
```

When a client-model type is branded, build fixtures through its parser instead
of casting or manually shaping objects.

API test pyramid:

- **Use cases** (`src/**/*.test.ts`): behaviour scenarios named
  `Given …, when …, then …`, through a module's `createSystemUnderTest` (real
  `InMemoryTodoRepository`, controllable `Clock`, sequential `IdGenerator`).
- **E2E** (`apps/api/test/*.e2e.test.ts`): the full Nest app (same pipeline as
  `main.ts`, through `configureApp`) called over HTTP with supertest. They run
  in memory by default, and against PostgreSQL when `TEST_DATABASE_URL` is set
  (CI does this with a Postgres service container). They never read
  `DATABASE_URL`, so they cannot wipe your development data.

## Code Style

- TypeScript strict mode is enabled.
- No `any` for application code.
- Prefer explicit return-value errors over thrown business errors.
- Use `readonly` data shapes where possible.
- Use package `exports` for public APIs.
- Keep imports scoped to the layer that owns the dependency.

## Tooling

Biome is the formatter and linter. VS Code should use the Biome extension as the
default formatter for this workspace. Prettier and ESLint are intentionally not
part of the active formatting path.

Shared config lives in `tooling/biome-config` and is consumed by workspace-level
`biome.json` files.

## Git Hooks and CI

The template includes Husky, Commitlint, and lint-staged.

Commit messages should follow Conventional Commits:

```txt
feat: add todo creation machine
fix: handle invalid todo gateway response
```

GitHub Actions run on every pull request and on `main`/`staging`: Biome,
typecheck, unit tests, migrations and e2e tests against a PostgreSQL service,
build, and the API contract check.

## Remote Caching

Turborepo remote caching can be enabled when needed:

```sh
npx turbo login
npx turbo link
```

## Useful Links

- [Turborepo](https://turbo.build/repo/docs)
- [Nest.js](https://docs.nestjs.com/)
- [XState](https://stately.ai/docs/xstate)
- [Mantine](https://mantine.dev/)
- [Biome](https://biomejs.dev/)
- [Zod](https://zod.dev/)
- [Vitest](https://vitest.dev/)
