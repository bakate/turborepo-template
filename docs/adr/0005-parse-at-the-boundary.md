# 5. Values are parsed once at the boundary into branded types

- Status: accepted
- Date: 2026-12-01
- PR: #4

## Context

A title was validated twice, by the HTTP schema and by the entity, and the
entity's check was unreachable over HTTP. Inside the API, a `string` title
said nothing about whether it had been checked.

## Decision

- A domain concept a primitive would blur gets a branded Zod schema owned
  by the domain: `todoTitleSchema` (trimmed, 1 to `TODO_TITLE_MAX_LENGTH`
  characters) infers `TodoTitle`.
- Request schemas compose the domain schemas, so the HTTP boundary parses
  them; repositories parse stored values back (storage is untrusted).
- Inside the boundary the type carries the guarantee: no re-check, no `as`
  cast. The only way to get a `TodoTitle` is to parse one.
- Limits are written once in the domain and reused by the SQL column, the
  OpenAPI document and the tests.

## Consequences

- The domain depends on Zod, a pure library with no I/O, in exchange for one
  source of truth for the rule, the type and the contract.
- Rules on a value alone are input errors, not business errors (ADR 0008).
