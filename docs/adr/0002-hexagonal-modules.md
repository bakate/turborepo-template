# 2. Each API module is split into domain, application, infrastructure and presentation

- Status: accepted
- Date: 2026-12-01
- PR: #1, #4

## Context

Business rules must be testable without HTTP or a database, and must
survive a change of framework, transport or storage. NestJS encourages
services decorated and injected everywhere, which ties rules to the
framework.

## Decision

- `apps/api/src/modules/<module>` holds the layers it needs:
  - `domain`: entities, value objects, rules. No NestJS, no I/O.
  - `application`: one class per use case and the ports it needs (types
    plus an injection token). No NestJS, no decorators.
  - `infrastructure`: adapters implementing the ports (Drizzle and
    in-memory repositories).
  - `presentation`: controllers, request schemas, response mapping,
    problem tables, OpenAPI. Controllers validate, call one use case and
    map its result.
- Dependencies point inward: `presentation` → `application` → `domain`.
- The module file (`<module>.module.ts`) is the only place that knows Nest,
  the ports and the adapters together: it builds each use case with
  `useFactory`.
- Cross-cutting ports (`Clock`, `IdGenerator`) live in
  `shared/application/ports`, provided by the global `SharedModule`.

## Consequences

- Use cases are tested with plain objects (ADR 0011); NestJS only appears
  in HTTP scenarios.
- A module could move to its own service without changing its domain.
- Wiring is explicit and a little verbose: one factory per use case.
