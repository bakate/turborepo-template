# AGENTS.md

The code is the reference: copy its architecture (hexagonal, light DDD) and
its Given/When/Then scenarios. `pnpm check` enforces the architecture; each
error says what to do instead and names the ADR that explains why. Fix the
code rather than the rule. A `biome-ignore` needs a reason that a reviewer
would accept.

## Where to look

- `apps/api/src/modules/todos`: the reference API module. Copy its
  structure, naming and tests for a new module, and leave it as it is.
- `apps/web/src/features/todos`: the reference web feature.
- `CODING_STANDARDS.md`: the rules that need judgement. Read it before
  writing code.
- `GLOSSARY.md`: the domain terms. Read it before naming anything; a new
  module adds its terms.
- `docs/adr/README.md`: the decisions. Read the ADR an error names, and
  record a new one when you make a decision a newcomer would ask about.
- `docs/security.md`: read it before adding authentication, personal data or
  an outbound request.
- `tooling/biome-config`: the architecture rules, each with scenarios of
  refused and accepted code.

## Recipe: add a use case

Run every command from the repository root.

1. **Scenarios first.** Write the scenarios in the module's test file,
   through its `test/create-system-under-test.ts`. Get them validated before
   implementing. Done when they fail for the missing behaviour:
   `pnpm --filter api exec vitest run <file>`.
2. **Domain.** Put rules on a single value in a branded Zod schema; put
   rules on state in the entity, returning a `Result`.
3. **Application.** One class per use case, dependencies as one named
   object. Add a port only for a new dependency.
4. **Infrastructure.** Implement the port in both the Drizzle and the
   in-memory adapters, with the same semantics. After changing a
   `*.table.ts`, run `pnpm db:generate --name <change>` and commit the SQL.
5. **Wiring.** Build the use case with `useFactory` in the module file.
6. **Presentation.** Request schema composed from domain schemas, thin
   controller, one problem per error code in the module's problem table,
   OpenAPI decorators. Then `pnpm generate:api` and commit the result.
7. **HTTP scenario.** One per new status, in `apps/api/test`.
8. **Check.** Break the rule once and watch its scenario fail. Done when
   `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` and
   `pnpm build` all pass.
