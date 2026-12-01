# AGENTS.md

Follow `CODING_STANDARDS.md` from the first line you write. Use the terms
of `GLOSSARY.md`. Respect the decisions in `docs/adr/` (index in
`docs/adr/README.md`); record a new one there when you make a decision a
newcomer would ask about. `docs/security.md` lists what the template
covers and what a project must add.

## Reference module

`apps/api/src/modules/todos` is the reference implementation. Copy its
structure, naming and tests for a new module; do not change it to fit a
new feature.

## Commands

Scripts live in the root `package.json`; the recipe below says when to run
each one. Run them from the repository root.

## Recipe: add a use case

1. **Scenarios first.** Write the `Given …, when …, then …` scenarios in the
   module's test file, through its `test/create-system-under-test.ts`. Get
   them validated before implementing. They must fail: run the file alone
   with `pnpm --filter api exec vitest run <file>`.
2. **Domain.** Put rules on a single value in a branded Zod schema; put
   rules on state in the entity, returning a `Result`.
3. **Application.** One class per use case, dependencies as one named
   object, time and ids from `Clock` and `IdGenerator`. Add a port only
   for a new dependency.
4. **Infrastructure.** Implement the port in both the Drizzle and the
   in-memory adapters, with the same semantics. After changing a
   `*.table.ts`, run `pnpm db:generate --name <change>` and commit the SQL.
5. **Wiring.** Build the use case with `useFactory` in the module file.
6. **Presentation.** Request schema composed from domain schemas, thin
   controller, one problem per error code in the module's problem table,
   OpenAPI decorators. Then `pnpm generate:api` and commit the result.
7. **HTTP scenario.** One per new status, in `apps/api/test`.
8. **Check.** Break the rule once and watch its scenario fail, then run
   `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` and
   `pnpm build`.
