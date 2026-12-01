# 7. Secrets come from the environment, settings have defaults in code

- Status: accepted
- Date: 2026-12-01
- PR: #1

## Context

`.env.example` listed every variable, secrets and defaults alike, so each
environment file restated values nobody needed to change, and a secret sat
among them unnoticed.

## Decision

- The configuration is two Zod schemas merged into `AppConfig`:
  - **secrets** (`DATABASE_URL`) come from the environment only, have no
    default, and are the only entries of `.env.example`, together with
    `TEST_DATABASE_URL` for the e2e tests;
  - **settings** (`PORT`, `LOG_LEVEL`, `PERSISTENCE`, pool size, CORS,
    rate limits) have versioned defaults and are overridden only when a
    deployment needs another value.
- The configuration is validated once at startup; an error names the
  variable and never echoes the rejected value.
- Code reads it through `ConfigService<AppConfig, true>` with
  `{ infer: true }`, never `process.env`, so keys and values are typed.

## Consequences

- A setting changes through review, in code; a secret changes in the
  platform's secret store.
- Unused variables are deleted rather than documented.
