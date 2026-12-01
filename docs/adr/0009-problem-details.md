# 9. Every error is an RFC 9457 problem with a stable `type`

- Status: accepted
- Date: 2026-12-01
- PR: #3

## Context

Errors used a home-made `{ error: { code, message, details } }` shape whose
field details carried Zod's English messages: a client could tell which
field failed but not why in a form it could translate, and the text changed
with Zod versions.

## Decision

- Every error response is `application/problem+json` with `type`, `title`,
  `status` and `detail`, written by one global filter, so 400, 404, 409,
  429, 500 and 503 share the shape.
- `type` is the stable code clients match on (`request/invalid`,
  `todo/already-completed`, `server/unavailable`...). There is no second
  `code` member. A published `type` never changes. `title` and `detail` are
  English, for debugging.
- `request/invalid` lists every invalid field in `errors[]` as
  `{ in, pointer, code, params }`: `in` is `body`, `query` or `path`,
  `pointer` is an RFC 6901 JSON pointer, `code` comes from a closed list
  (`required`, `too_short`, `too_long`, `invalid_format`...) and `params`
  carries what a message needs (`minimum`, `maximum`, `format`).
- Each module keeps its problems in one table (`todo-problems.ts`) used by
  the controller, the OpenAPI document and the tests.
- The rejected input, a body-parser message and an unexpected error's
  message or stack never reach the response.

## Consequences

- The OpenAPI document lists every `type` per status, so the generated
  client types carry the union.
- Clients write their own messages from `code` and `params`.
