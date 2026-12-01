# 1. Bootstrap every project from this template, on Node 26 LTS

- Status: accepted
- Date: 2026-12-01
- PR: #5

## Context

Each new project needs a production-ready base on day one: monorepo, NestJS
API, React frontend, strict TypeScript, linting, tests, commit conventions
and an OpenAPI contract. Rebuilding it per project costs a day and drifts.

## Decision

- Keep one stack, each piece for a present need:
  - **Turborepo + pnpm workspaces**: the API, the frontend and the shared
    tooling version together; one command builds or tests them all.
  - **NestJS**: modules and dependency injection give the hexagonal split
    (ports, adapters) a home without hand-written wiring, and its Swagger
    module generates the OpenAPI document the frontend types come from.
  - **Zod**: one schema validates untrusted input and infers its type, for
    HTTP, storage and configuration (ADR 0005, ADR 0007).
  - **PostgreSQL + Drizzle**: SQL migrations reviewed like code, typed
    queries that never leave the infrastructure layer.
  - **React + Vite + Mantine** on the frontend.
  - **Biome, Vitest, Husky, Commitlint**: one fast linter and formatter, one
    test runner for both apps, conventions checked on commit.
- A new project starts from this template and deletes the `todos` sample
  once its first module exists; the sample is the reference an agent copies.
- Node 26 LTS is the only supported runtime. `.nvmrc` holds the major,
  `engines.node` sets the floor at `^26.13.0`, and `engineStrict` in
  `pnpm-workspace.yaml` makes install fail on another version. CI reads
  `.nvmrc`. pnpm settings live in `pnpm-workspace.yaml`, not `.npmrc`, which
  npm also reads and warns about.

## Consequences

- A clone installs, builds and tests with the documented commands, on one
  Node version.
- Fixes found while delivering a project are backported here, so the next
  project starts from them.
