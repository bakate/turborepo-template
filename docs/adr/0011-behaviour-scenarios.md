# 11. Tests are behaviour scenarios through a system under test

- Status: accepted
- Date: 2026-12-01
- PR: #4, #3

## Context

Tests asserted the structure of entities and DTOs, broke on every
refactor, and used a real clock and random ids, so the pagination e2e test
slept between requests to get distinct timestamps.

## Decision

- A test is a scenario observed through a public seam: a module's use
  cases, or the HTTP contract. Its name reads
  `Given …, when …, then …`, and its body has one action.
- Wiring and fixtures live behind a `createSystemUnderTest` helper: one per
  module for use cases (in-memory repository, controllable `Clock`,
  sequential `IdGenerator`), one for HTTP (the whole app, with the `Clock`
  provider overridden).
- Expected values are imported from production (`TODO_TITLE_MAX_LENGTH`,
  the problem tables), never copied.
- Each scenario is checked once by breaking the behaviour it names.

## Consequences

- An internal refactor keeps the suite green; a behaviour change turns
  exactly the scenarios that name it red.
- Scenarios are deterministic: time passes only when a test says so.
