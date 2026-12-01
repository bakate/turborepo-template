# 3. Expected failures are typed `Result` values, exceptions are for bugs

- Status: accepted
- Date: 2026-12-01
- PR: #1, #4

## Context

A thrown business error is invisible in a signature: nothing forces the
caller to handle "already completed" or "not found", and the HTTP mapping
ends up spread across `catch` blocks.

## Decision

- A failure the business expects (a todo already completed, not found,
  modified concurrently) is a `Result` failure with a stable `code`, typed
  per operation: `CompleteTodoError` lists only what completing can return.
- `throw` is kept for programmer errors and invalid configuration at
  startup.
- The presentation layer maps each code to its HTTP problem in one lookup
  table that `satisfies Record<Code, Problem>`, so a new code fails the
  build until it is mapped (ADR 0009).

## Consequences

- The compiler checks that every expected failure is handled and mapped.
- An operation that cannot fail returns its value directly: once the title
  is parsed (ADR 0005), creating a todo returns a `Todo`, not a `Result`.
