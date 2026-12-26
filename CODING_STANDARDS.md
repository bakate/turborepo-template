# Coding standards

Write code a reviewer reads once and trusts. These rules apply to every
contribution, human or agent, and need judgement: what a tool can check is
in `pnpm check` and `pnpm typecheck` instead (ADR 0012).

## Language

- Everything is in English: code, comments, UI, commits and docs.
- Domain concepts use the terms from `GLOSSARY.md`, with no synonyms.

## Architecture

- A module or a web feature creates only the layers it needs (ADR 0002,
  ADR 0014).
- Controllers stay thin: they validate input, call one use case and map its
  result to a response.
- The Drizzle and in-memory adapters of a port behave the same: same order,
  same failures.

## Types and errors

- Data shapes are `readonly`.
- A failure the business expects (a todo already completed, a stale update)
  is a typed `Result`. An exception means a bug, or an invalid configuration
  at startup (ADR 0003).
- A domain concept that a primitive would blur gets its own type, such as
  the branded `TodoTitle` (ADR 0005).

## Parse at the boundary, trust inside

Untrusted input (HTTP, environment, storage, user input) is validated once,
at the boundary, with a Zod schema, and the inferred type carries the
guarantee inward. Inside the boundary, a value typed `string` is a valid
string: use it directly. Absence is modelled in the schema and the type
(`.optional()`, discriminated unions), so the compiler, not a runtime
check, says when a value can be missing.

Read the API configuration through `ConfigService<AppConfig, true>` with
`{ infer: true }` (ADR 0007).

## Single source of truth

Every shared constant, list or type lives in one module and is imported
everywhere else, tests included. Tests import the production values
(`API_GLOBAL_PREFIX`, `TODO_TITLE_MAX_LENGTH`, the problem tables), so a
change in one place reaches the whole suite.

## Lookup tables for value mapping

When code maps one value to another, write a typed lookup object and index
it. Keep `if` and `switch` for genuinely different behaviour.

```ts
export const todoProblemByCompleteTodoError = {
  [TODO_NOT_FOUND]: todoProblems.notFound,
  [TODO_ALREADY_COMPLETED]: todoProblems.alreadyCompleted,
  [TODO_CONCURRENT_MODIFICATION]: todoProblems.concurrentModification,
} as const satisfies Record<CompleteTodoError["code"], TodoProblem>;
```

`satisfies Record<…>` makes the compiler flag the missing entry when a new
code is added.

## Named intent over clever chains

Choose the pipeline a reader parses in one pass: `map` and `filter` over
`reduce` for transformations. When a chain or a comparator encodes an
idea, extract it into a small named function (`mostRecentFirst`) so the
call site states the intent. When the same values always travel together,
give them a type of their own.

## Honest complexity

Know the Big O of every loop. A search inside a loop (`find`, `includes`,
`indexOf`) makes it quadratic: build a `Map` or a `Set` once, before the
loop.

## YAGNI

Build what the current issue asks for. Options, parameters and
abstractions arrive with their second real caller.

## Comments only when essential

No comment by default. A comment stays only for a why the code cannot
show, in one line when it can:

- **security**: what keeps a secret or a stack trace out of a response or
  a log;
- **privacy**: what personal data must not leave, and why;
- **a workaround** for a bug in a library, a runtime or a browser;
- **an external constraint**: a protocol, an RFC, a provider's limit, a
  rule another tool depends on, the reason of a `biome-ignore`.

```ts
// RFC 9457: clients match on `type`, so a published type never changes.
export const todoProblems = { … };

// Not: "Creates a todo and saves it."
```

A type gets a doc comment only when it holds an invariant a reader could
break. The same rule applies to configuration files.

## Tests

A test is a behaviour scenario: someone outside the code could notice when
it breaks (ADR 0011). The linter checks its `Given …, when …, then …` name,
not what it observes.

- Observe it through a public seam: a module's use cases, a web feature's
  machines, the HTTP contract, the configuration at startup, or the rendered
  screen.
- An adapter, a schema or a mapper has no test of its own: the scenarios
  that go through it cover it. A test that a refactor alone can break is
  removed.
- Wiring, transport and fixtures live behind a package-local
  `createSystemUnderTest` helper. The scenario body reads as Given, then
  one When (a single action), then Then (the observed result).
- Each scenario goes red when the behaviour it names breaks. Check it once
  by breaking the code.
- Screen tests query by role and import expected texts from the messages
  catalogue.
- A pull request tests one seam, in one test file, unless its criteria
  need two.

## UI

- Every user-facing text lives in the catalogue
  `apps/web/src/shared/messages/en.json`, grouped by feature, and only the UI
  reads it. Everything else returns a `code` (ADR 0015).
- Dates, prices and rates are displayed through the shared `Intl` formatters
  of `apps/web/src/shared/formatters.ts`, in the reader's locale. A new kind
  of value adds its formatter there.
- Every style value comes from the theme. A missing token is added to the
  theme.
- Every control works with the keyboard and shows a visible focus ring.
- JSX returned by a callback or a component also uses a ternary with an
  explicit `null` branch: the linter sees `&&` only when it is written
  directly between tags.

## Commits and pull requests

- The pull request title becomes the commit on `main`.
- Stacked pull requests are merged from the bottom; after each squash
  merge, the next one is rebased onto `main`
  (`git rebase --onto origin/main <old-base-commit>`).
- The description is short: under five lines in all, saying what changes
  and why, and referencing its issue (`Closes #2`, `Refs #1`). The diff,
  the commit and the CI show the rest.
