# 4. API files import each other through a `#src/*` subpath import

- Status: accepted
- Date: 2026-12-01
- PR: #4, fixed in #3

## Context

Imports reached shared modules through relative paths up to `../../../../`,
whose depth changed with the importing file. The API is compiled by `tsc`
to CommonJS and run as `node dist/main.js`; `tsc` does not rewrite import
specifiers, so a `tsconfig` `paths` alias would type-check and then fail in
the built server unless a rewriting tool ran after every build.

## Decision

- `apps/api/package.json#imports` maps `#src/*` to `./src/*.ts` under the
  `development` condition and to `./dist/*.js` by default. Node, TypeScript
  and Vite read this field natively: no dependency is added.
- Every tool that runs the sources sets the `development` condition: `tsc`
  (`customConditions`), `tsx` (`--conditions=development`), Vitest
  (`ssr.resolve.conditions`) and drizzle-kit
  (`NODE_OPTIONS=--conditions=development`).
- `node dist` passes no condition and resolves to `dist/`.
- `tsconfig.json` sets `"module": "Node20"`: NestJS 12 ships ESM only, and
  this mode lets the CommonJS build `require()` it, as Node 26 does natively.
- Only imports that leave their directory use the alias; `./` imports stay
  relative. No barrel `index.ts`.

## Consequences

- A file moves without its cross-directory imports changing.
- A tool missing the condition silently reads a stale `dist/`: drizzle-kit
  reported "No schema changes" until #3 added the condition. A new script
  that runs the sources must set it.
