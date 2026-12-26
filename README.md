# Turborepo Template

A full-stack Turborepo template with a production-ready Nest.js API
(PostgreSQL, migrations, structured logs, health checks, RFC 9457 errors,
optimistic locking, e2e tests), a React/Vite frontend with client models and
XState machines organised by feature, and a strict TypeScript/Biome
toolchain.

Maintained by [Bakate](https://github.com/bakate/turborepo-template).

Before contributing, human or agent: [`AGENTS.md`](AGENTS.md),
[`CODING_STANDARDS.md`](CODING_STANDARDS.md), [`GLOSSARY.md`](GLOSSARY.md),
[the ADRs](docs/adr/README.md) and [the security note](docs/security.md).

## Stack

- **Monorepo**: Turborepo + pnpm workspaces
- **Backend**: Nest.js, DDD, hexagonal architecture, Zod validation, Scalar docs
- **Database**: PostgreSQL 18, Drizzle ORM, SQL migrations (drizzle-kit)
- **Observability**: pino structured logs, request id propagation, health checks
- **Frontend**: React, Vite, Mantine
- **Application state**: XState machines kept with their frontend feature
- **Client models**: TypeScript models per feature, validated by Zod
- **Quality**: Biome, Vitest, strict TypeScript, Husky, Commitlint, lint-staged

## Prerequisites

- Node.js 26 LTS (`^26.13.0`, see `.nvmrc`): installation fails on any other
  version (ADR 0001)
- pnpm `>=11`
- Docker (optional: only for PostgreSQL)

## Quick start

```sh
pnpm install
pnpm dev          # in-memory repositories, no Docker
```

With PostgreSQL:

```sh
cp apps/api/.env.example apps/api/.env   # secrets only
pnpm db:up        # PostgreSQL 18 in Docker (creates the app and app_test databases)
pnpm db:migrate   # applies the SQL migrations
PERSISTENCE=postgres pnpm dev
```

`PERSISTENCE` explicitly selects the persistence adapter: `memory` (the
default in development and test) or `postgres`. In production, the API
refuses to start without `PERSISTENCE=postgres` and a `DATABASE_URL`
(ADR 0006).

Coming from a PostgreSQL 17 volume? Its data directory is not compatible
with PostgreSQL 18: run `docker compose down -v` (local data is lost), then
`pnpm db:up` and `pnpm db:migrate`.

Default local URLs:

- API: `http://localhost:3000/api`
- API documentation: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/docs/openapi.json`
- Web: `http://localhost:5173`

## Scripts

| Command                       | Purpose                                                                                             |
| :---------------------------- | :-------------------------------------------------------------------------------------------------- |
| `pnpm dev`                    | Runs the development tasks through Turborepo                                                        |
| `pnpm build`                  | Builds every app and package                                                                        |
| `pnpm test`                   | Unit scenarios of the whole monorepo                                                                |
| `pnpm test:e2e`               | Starts the API and tests it over HTTP (in memory, or on PostgreSQL when `TEST_DATABASE_URL` is set) |
| `pnpm test:coverage`          | Tests with coverage, where it is configured                                                         |
| `pnpm db:up` / `pnpm db:down` | Starts / stops PostgreSQL (docker-compose)                                                          |
| `pnpm db:generate`            | Generates a SQL migration from the Drizzle schema                                                   |
| `pnpm db:migrate`             | Applies pending migrations to `DATABASE_URL`                                                        |
| `pnpm check`                  | Biome lint and format check                                                                         |
| `pnpm typecheck`              | Type checking of the whole monorepo                                                                 |
| `pnpm generate:api`           | Generates the OpenAPI JSON and the frontend's API types                                             |
| `pnpm check:api-contract`     | Fails when the committed API artifacts are stale                                                    |
| `pnpm format`                 | Biome formatting                                                                                    |
| `pnpm clean`                  | Deletes build artifacts and caches                                                                  |

Recommended validation before a commit:

```sh
pnpm check
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

## Workspace layout

```txt
apps/
  api/        Nest.js HTTP API
  web/        React + Vite frontend

tooling/
  biome-config/    Shared Biome configuration and architecture rules
  typescript/      Shared TypeScript configurations
  openapi-codegen/ Type generation from OpenAPI, isolated

docs/
  adr/             Architecture decisions
  security.md      OWASP Top 10: what is covered, known limits

docker-compose.yml PostgreSQL for local development and e2e tests
```

## Backend architecture

The API lives in `apps/api` and follows, module by module, a light DDD and
hexagonal split (ADR 0002).

```txt
apps/api/src/modules/todos/
  domain/          Entity, value objects and business rules
  application/     Use cases and ports
  infrastructure/  Technical adapters: Drizzle and in-memory repositories
  presentation/    HTTP controllers, request schemas, problems, OpenAPI
  test/            createSystemUnderTest for the use case scenarios

apps/api/src/shared/
  application/ports/        Clock, IdGenerator
  infrastructure/database/  pg pool, Drizzle client, schema index, migrator
  infrastructure/logging/   pino logger and request id
  presentation/             Problem details, exception filter, Zod pipe, docs, routes
```

Path of a request:

```txt
HTTP -> Zod pipe -> Controller -> Use case -> Domain entity
                                     |
                              TodoRepository (port)
                                /              \
              DrizzleTodoRepository      InMemoryTodoRepository
                 (PostgreSQL)          (PERSISTENCE=memory, tests)
```

Rules:

- `domain` holds the business rules, with no dependency on Nest.
- `application` holds use cases and ports in plain TypeScript, with no
  dependency on Nest and no decorators.
- `infrastructure` implements the ports.
- `presentation` translates HTTP requests and responses to and from the use
  cases.
- Controllers stay thin: they validate input, call a use case and translate
  its result.

The API currently includes:

- Helmet security headers
- Rate limiting with `@nestjs/throttler`
- Zod validation of requests (body, query and path parameters)
- RFC 9457 `application/problem+json` errors with a stable `type`
  (`request/invalid`, `todo/already-completed`…). Invalid input lists each
  field in `errors[]` (`in`, `pointer`, `code`, `params`); each business
  error maps to a problem in one lookup table per module; an unexpected 5xx
  error is logged with its stack and never returned to the client (ADR 0008,
  ADR 0009)
- Optimistic locking: with a `version` column, two concurrent updates of the
  same todo give one success and one `409 todo/concurrent-modification`
  (ADR 0010)
- Configuration validated at startup (fail fast). Secrets come from the
  environment only, settings have their defaults in code (ADR 0007)
- PostgreSQL through Drizzle, versioned SQL migrations, and a connection pool
  closed on shutdown (`SIGTERM`)
- Structured JSON logs (pino, human-readable in development) with an
  `X-Request-Id` reused from the caller when it is safe, generated otherwise,
  returned in the response and attached to every log line
- `GET /api/health/live` (liveness) and `GET /api/health` (readiness: checks
  the database, `503` when it is unavailable)
- Pagination (`limit`, `offset`) backed by an index on `created_at`
- Scalar API documentation

Sample endpoints:

| Method  | Path                           | Result                                                                                      |
| :------ | :----------------------------- | :------------------------------------------------------------------------------------------ |
| `POST`  | `/api/todos`                   | `201`, or `400 request/invalid`                                                             |
| `GET`   | `/api/todos?limit=20&offset=0` | `200`, most recent first                                                                    |
| `PATCH` | `/api/todos/:id/complete`      | `200`, `404 todo/not-found`, `409 todo/already-completed` or `todo/concurrent-modification` |
| `GET`   | `/api/health`                  | `200 {"status":"ok","database":"up"}` or `503 server/unavailable`                           |

### Add a module

The step-by-step recipe is in [`AGENTS.md`](AGENTS.md). In short:

1. `domain/`: an entity with a factory (`create`), a rehydration method
   (`restore`) and business methods that return a `Result` instead of
   throwing. A concept that a primitive would blur gets a branded Zod schema
   (`todoTitleSchema`, ADR 0005).
2. `application/`: a port (`XRepository` type + injection token) and one
   class per use case, in plain TypeScript, with its dependencies passed as
   one object. Time and ids come from the shared `Clock` and `IdGenerator`
   ports.
3. `infrastructure/`: a Drizzle table (`x.table.ts`, exported from
   `shared/infrastructure/database/schema.ts`), a Drizzle repository and an
   in-memory repository, with the same semantics.
4. `presentation/`: Zod schemas, controller, a table with one problem per
   error code (`satisfies Record<ErrorCode, Problem>`), OpenAPI.
5. `pnpm db:generate --name add_x && pnpm db:migrate`, then
   `pnpm generate:api`.
6. `Given …, when …, then …` scenarios through the module's
   `test/create-system-under-test.ts`, and HTTP scenarios through
   `apps/api/test/create-system-under-test.ts` (ADR 0011).
7. Imports that leave their directory go through `#src/*`, never through
   `../` (ADR 0004).

## Database

- The schema is in TypeScript (`*.table.ts`); migrations are SQL in
  `apps/api/drizzle`, reviewed and committed like code.
- `pnpm db:generate --name <change>` compares the schema and writes a
  migration; `pnpm db:migrate` applies it. In production, run
  `pnpm --filter api db:migrate:prod` (compiled, no dev dependency) as a
  release step, before starting the new version.
- Repositories translate rows into domain entities (`Todo.restore`): Drizzle
  types never leave the infrastructure.
- `add` inserts; `update` runs `UPDATE ... WHERE id = $1 AND version = $2`
  and increments the version: a stale write fails instead of overwriting.

Format of an error:

```json
{
  "type": "request/invalid",
  "title": "The request is invalid.",
  "status": 400,
  "detail": "One or more fields are invalid.",
  "errors": [
    {
      "in": "body",
      "pointer": "/title",
      "code": "too_long",
      "params": { "maximum": 120 }
    }
  ]
}
```

Field codes: `required`, `invalid_type`, `too_short`, `too_long`,
`too_small`, `too_large`, `invalid_format`, `invalid_value`,
`unrecognized_key`, `invalid`. The client translates `code` and `params` into
its own message; `title` and `detail` are in English, for debugging.

Secrets, read from the environment only (`apps/api/.env` locally, the
platform's secret store in production), with no default value:

| Variable            | Purpose                                                   |
| :------------------ | :-------------------------------------------------------- |
| `DATABASE_URL`      | PostgreSQL URL, required when `PERSISTENCE=postgres`      |
| `TEST_DATABASE_URL` | Database used by `pnpm test:e2e` (its tables are emptied) |

Settings, with their defaults in `apps/api/src/config/app.config.ts`; set one
only when a deployment needs another value:

| Variable                | Default       | Purpose                                         |
| :---------------------- | :------------ | :---------------------------------------------- |
| `NODE_ENV`              | `development` | `development`, `test` or `production`           |
| `PORT`                  | `3000`        | HTTP port of the API                            |
| `LOG_LEVEL`             | `info`        | pino level (`debug`, `info`, `warn`, `silent`…) |
| `PERSISTENCE`           | `memory`      | `memory` or `postgres` (required in production) |
| `DATABASE_POOL_MAX`     | `10`          | Maximum number of connections in the pg pool    |
| `CORS_ORIGIN`           | not set       | Allowed CORS origin                             |
| `API_RATE_LIMIT_TTL_MS` | `60000`       | Rate limit window, in milliseconds              |
| `API_RATE_LIMIT_LIMIT`  | `100`         | Maximum number of requests per window           |

## Frontend architecture

The frontend lives in `apps/web`. React mostly composes the UI. Frontend
workflows are kept with the feature that owns them.

```txt
apps/web/src/
  features/
    todos/
      domain/         Client models and their Zod schemas
      application/    XState machines and ports, framework-agnostic
      infrastructure/ Browser adapters and HTTP gateways
      *.ts            React hooks that connect the UI to the machines
  shared/             UI messages and Intl formatters, used by every feature
  main.tsx            Application composition
```

The Vite dev server proxies `/api` to `http://localhost:3000`: the web app
calls the API with relative URLs.

The layer, import and test rules of the API apply here too (ADR 0014).

## API contract generation

The API owns the HTTP contract. `pnpm generate:api` produces:

- `apps/api/openapi/openapi.json`, directly from the Nest application
- `apps/web/src/generated/api/types.gen.ts`, from that local OpenAPI document

The feature's HTTP gateway uses the generated types for its URLs and request
bodies. Responses go through Zod schemas instead, because TypeScript types do
not validate untrusted JSON.

The generator is isolated in `tooling/openapi-codegen`. Generated files are
never edited by hand.

## Frontend domain

`apps/web/src/features/todos/domain` holds the client representation of todos
and the Zod parsing used at the HTTP boundaries. It is deliberately separate
from the backend domain entity.

Responsibilities:

- Branded identifiers
- Validation of entities and value objects
- Runtime validation of remote data

Do not import React, Nest, an HTTP client, a browser API or a database client
into the domain.

## Frontend application layer

`apps/web/src/features/todos/application` holds the workflows of the todos
feature, independent of any framework. They currently rely on XState
machines.

React hooks import their machines directly from the feature:

```ts
import { createTodoMachine } from "./application/machines/create-todo.machine";
import { todoListMachine } from "./application/machines/todo-list.machine";
```

Machines and ports stay independent of React and browser APIs. No barrel
`index.ts` file: module imports are explicit.

### Gateways

A gateway is an application port: it describes what the application needs
from the outside world without knowing how it is implemented.

```txt
XState machine
  -> TodoGateway port
    -> TodoHttpGateway adapter in apps/web
```

- `TodoGateway`: the application contract
- `TodoHttpGateway`: the browser HTTP implementation, with `fetch`

The workflows stay reusable if the UI moves from React to another framework.

## Tests

Tests are behaviour scenarios named `Given …, when …, then …`, observed
through a public seam (ADR 0011).

The API test pyramid:

- **Use cases** (`src/**/*.test.ts`): through the module's
  `createSystemUnderTest` (real `InMemoryTodoRepository`, controllable
  `Clock`, sequential `IdGenerator`). No mocks.
- **HTTP** (`apps/api/test/*.e2e.test.ts`): the whole Nest application (the
  same pipeline as `main.ts`, through `configureApp`), called over HTTP with
  supertest, with the clock replaced. In memory by default, on PostgreSQL when
  `TEST_DATABASE_URL` is set (CI does so with a Postgres service). These tests
  never read `DATABASE_URL`: they cannot erase your development data.

On the web side, `@faker-js/faker` generates test data; keep assertions
deterministic by storing generated values in local constants. When a client
model type is branded, build fixtures with its schema rather than with a
cast.

## Code style

`pnpm check` enforces the rules a tool can check, architecture included
(ADR 0012). [`CODING_STANDARDS.md`](CODING_STANDARDS.md) holds the rules that
need judgement.

## Tooling

Biome is the formatter and the linter. VS Code must use the Biome extension
as this workspace's default formatter. Prettier and ESLint are not part of
the formatting toolchain.

The shared configuration lives in `tooling/biome-config` and is extended by
each workspace's `biome.json`.

## Git hooks and CI

| When         | Check                                              |
| :----------- | :------------------------------------------------- |
| `pre-commit` | Biome on staged files (lint-staged)                |
| `commit-msg` | Commit message (Commitlint)                        |
| `pre-push`   | Typecheck and unit tests, with the Turborepo cache |
| Pull request | Pull request title (Commitlint) and the whole CI   |

Commit messages and pull request titles follow Conventional Commits, with a
lower-case subject. The scope is optional; the accepted values are in
`commitlint.config.js`:

```txt
feat(api): add todo deletion
fix(web): handle an invalid todo gateway response
```

GitHub Actions runs on every pull request and on `main`/`staging`: Biome,
typecheck, unit tests, migrations and e2e tests on a PostgreSQL service,
build, and the API contract check. The CI token is limited to
`contents: read`.

## Remote cache

Turborepo's remote cache is enabled on demand:

```sh
npx turbo login
npx turbo link
```

## Useful links

- [Turborepo](https://turbo.build/repo/docs)
- [Nest.js](https://docs.nestjs.com/)
- [Drizzle](https://orm.drizzle.team/)
- [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)
- [XState](https://stately.ai/docs/xstate)
- [Mantine](https://mantine.dev/)
- [Biome](https://biomejs.dev/)
- [Zod](https://zod.dev/)
- [Vitest](https://vitest.dev/)
