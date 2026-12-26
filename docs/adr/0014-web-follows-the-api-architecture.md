# 14. The web app follows the same architecture rules as the API

- Status: accepted
- Date: 2026-12-26
- PR: #11

## Context

The web app had its own habits: a `model` layer, `../../../../` imports,
type assertions on HTTP responses and other test names. In a template, people
and agents copy what they see, so two styles spread both.

## Decision

- A feature in `apps/web/src/features/<feature>` has the layers it needs:
  `domain`, `application`, `infrastructure`. The hooks at its root connect
  them to React.
- `domain` and `application` import neither React nor a UI library. XState is
  allowed in `application`, where a machine is the use case.
- A feature does not import another one (ADR 0013); `main.tsx` composes them.
- Imports use the `#src/*` alias of ADR 0004. `apps/web/package.json#imports`
  maps `#src/*` to `./src/*.ts`; a component is imported with its extension,
  `#src/<path>.tsx`. No condition is needed: Vite always reads the sources.
- Both apps extend `@workspace/biome-config/architecture` (ADR 0012).
- `{} as T` stays allowed in `*.machine.ts` files: XState declares the types
  of a machine that way.

## Consequences

- One set of rules and scenarios covers both apps.
- The gateway parses the whole response with one Zod schema, so an unexpected
  shape is always an invalid response, never an assumed type.
