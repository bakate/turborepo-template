# 6. The persistence adapter is chosen explicitly with `PERSISTENCE`

- Status: accepted
- Date: 2026-12-01
- PR: #1

## Context

The API fell back to in-memory repositories whenever `DATABASE_URL` was
missing. A typo in a deployment would have started a server that loses
every write, and a stale local `.env` silently switched adapters.

## Decision

- The `PERSISTENCE` setting is `memory` or `postgres`. It defaults to
  `memory` in development and test, so a clone runs without Docker.
- Startup fails when `NODE_ENV=production` and `PERSISTENCE` is not
  `postgres`, or when `PERSISTENCE=postgres` has no `DATABASE_URL`.
- Each module picks its adapter once, in its Nest module; use cases never
  know which one they get.
- The in-memory adapter keeps the PostgreSQL semantics (ordering, version
  checks), so use case scenarios stay meaningful.

## Consequences

- Running on PostgreSQL locally takes `PERSISTENCE=postgres pnpm dev`.
- E2E tests pick `postgres` only when `TEST_DATABASE_URL` is set, and never
  read `DATABASE_URL`, so they cannot truncate development data.
