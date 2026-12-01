# Coding standards

Write code a reviewer reads once and trusts. These rules apply to every
contribution, human or agent. Formatting, import order and the lint rules
that Biome and `tsc` enforce are not repeated here: run `pnpm check` and
`pnpm typecheck`.

## Language

- Code, identifiers, commits, ADRs and technical docs are in English.
- The UI and the README are in French.
- Domain concepts use the terms from `GLOSSARY.md`, with no synonyms.

## Architecture

API modules (`apps/api/src/modules/<module>`) follow a light DDD and
hexagonal split, and create only the layers they need (ADR 0002):

- `domain`: business rules. No NestJS, no I/O.
- `application`: use cases and ports. No NestJS, no decorators.
- `infrastructure`: adapters that implement ports.
- `presentation`: HTTP. Controllers stay thin: they validate input, call a
  use case and map its result to a response.

A dependency points inward only: `presentation` → `application` →
`domain`. Import modules explicitly, with no barrel `index.ts`. In the API,
an import that climbs out of its directory goes through the `#src/*`
alias (`#src/shared/result`), and an import of the same directory or
below stays relative (`./todo.table`, `./todo-problems`); never write
`../` (ADR 0004). A workspace package exposes its public API through
`package.json#exports`.

## Types and errors

- TypeScript is strict. No `any`, and no `as` cast to silence the compiler.
- Data shapes are `readonly`.
- An expected failure (a todo already completed, a stale update) is a
  typed `Result` failure, never an exception. `throw` is kept for
  programmer errors and for invalid configuration at startup (ADR 0003).
- A domain concept that a primitive would blur gets its own type, such as
  the branded `TodoTitle` (ADR 0005).

## Parse at the boundary, trust inside

Untrusted input (HTTP, environment, storage, user input) is validated once,
at the boundary, with a Zod schema, and the inferred type carries the
guarantee inward. Inside the boundary, a value typed `string` is a valid
string: use it directly. Absence is modelled in the schema and the type
(`.optional()`, discriminated unions), so the compiler, not a runtime
check, says when a value can be missing.

The API configuration is the Zod-validated `AppConfig`. Read it through
`ConfigService<AppConfig, true>` with `{ infer: true }`, never through a
string key with a cast or through `process.env` (ADR 0007).

## Single source of truth

Every shared constant, list or type lives in one module and is imported
everywhere else, tests included. A route prefix, an error type or a limit
is written once. Tests import the production values (`API_GLOBAL_PREFIX`,
`TODO_TITLE_MAX_LENGTH`, the problem tables) instead of copying them, so a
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

## Named arguments from three parameters

A function that takes three or more parameters takes one object instead,
and every call passes it with named properties. The call then reads
without opening the function, and adding a parameter changes no existing
call.

```ts
new CreateTodoUseCase({ todoRepository, clock, idGenerator });

// Not: new CreateTodoUseCase(todoRepository, clock, idGenerator)
```

A rest parameter (`...parts`) does not count. When the same values always
travel together, a type that owns them reads better than a parameter
object.

## Named intent over clever chains

Choose the pipeline a reader parses in one pass: `map` and `filter` over
`reduce` for transformations. When a chain or a comparator encodes an
idea, extract it into a small named function (`mostRecentFirst`) so the
call site states the intent.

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
  rule another tool depends on.

Everything else is removed: what the code does, a name, a signature, an
error message repeated, the history of a change. A precise name and a
precise error already document the code, and Git keeps the history.

```ts
// RFC 9457: clients match on `type`, so a published type never changes.
export const todoProblems = { … };

// Not: "Creates a todo and saves it."
```

A type gets a doc comment only when it holds an invariant a reader could
break. The same rule applies to configuration files (YAML, JSON with
comments).

## Tests

- A test is a behaviour scenario observed through a public seam: a
  module's use cases, the HTTP contract, or the rendered screen. It never
  asserts private structure, so an internal refactor does not break it
  (ADR 0011).
- Its name reads as a sentence in domain language:
  `Given …, when …, then …`.
- Wiring, transport and fixtures live behind a package-local
  `createSystemUnderTest` helper. The scenario body reads as Given, then
  one When (a single action), then Then (the observed result).
- Time and ids come from the `Clock` and `IdGenerator` ports, so a scenario
  controls them instead of sleeping or matching random values.
- Each scenario goes red when the behaviour it names breaks. Check it once
  by breaking the code.
- Screen tests query by role and import expected texts from the messages
  module.
- A pull request tests one seam, in one test file, unless its criteria
  need two.

## UI

- Every user-facing text lives in the messages module. Prices and rates
  go through the shared `Intl` formatters.
- Every style value comes from the theme. A missing token is added to the
  theme, never inlined.
- Every control works with the keyboard and shows a visible focus ring.
- Conditional rendering is a ternary with an explicit `null` branch, never
  `&&`. A falsy `0` or `""` on the left of `&&` renders as text, and the
  ternary states both outcomes.

```tsx
{
  todos.data === undefined ? null : <TodoList todos={todos.data} />;
}

// Not: {todos.data !== undefined && <TodoList todos={todos.data} />}
```

## Commits and pull requests

- Pull requests are squash-merged, so the pull request title becomes the
  commit on `main`. It follows
  [Conventional Commits](https://www.conventionalcommits.org/) like local
  commits, which only the `commit-msg` hook checks. The subject starts in
  lower case (`feat(api): add …`).
- A pull request holds a single commit: amend it rather than stacking
  fix-up commits.
- Stacked pull requests are merged from the bottom; after each squash
  merge, the next one is rebased onto `main`
  (`git rebase --onto origin/main <old-base-commit>`).
- The description is short: under five lines in all, saying what changes
  and why, and referencing its issue (`Closes #2`, `Refs #1`). The diff,
  the commit and the CI show the rest.
- A decision a newcomer would ask about is recorded as a short ADR in
  `docs/adr`, listed in `docs/adr/README.md`.
