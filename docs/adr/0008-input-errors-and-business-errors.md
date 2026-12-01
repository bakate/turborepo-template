# 8. Input errors and business errors are different kinds of failure

- Status: accepted
- Date: 2026-12-01
- PR: #3

## Context

"A title cannot be blank" was a domain error, `INVALID_TODO_TITLE`, while
"a todo cannot be completed twice" was one too. They differ: the first
needs only the value, the second needs the stored state. A form with
dozens of fields needs every invalid field at once, named and explained;
a business rule fails one at a time and asks for another action.

## Decision

| | Input error | Business error |
| :-- | :-- | :-- |
| Example | blank title, malformed UUID, page size over 100 | todo already completed, modified concurrently |
| Needs stored state | no | yes |
| How many | all fields at once | one |
| Where | parsed at the boundary (ADR 0005) | domain or use case `Result` (ADR 0003) |
| HTTP | `400 request/invalid` with `errors[]` | `404` / `409` with a business `type` |

- A rule on a value alone lives in its value object's schema and is
  checked at the boundary.
- A rule that needs state lives in the domain or the use case.
- For a scheduling domain: "a slot ends after it starts" is an input
  error on a `TimeSlot` value; "this person is already booked on an
  overlapping slot" is a business error.

## Consequences

- The client shows field errors next to their fields and business errors
  as a message with a next step.
- A use case receives only parsed values, so it has fewer failure paths.
