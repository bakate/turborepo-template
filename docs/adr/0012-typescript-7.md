# 12. Type-check and build with TypeScript 7, the native compiler

- Status: accepted
- Date: 2026-12-20

## Context

TypeScript 7 is the Go port of the compiler: the same language and
`tsconfig`, a faster `tsc`, but no JavaScript compiler API
(`require("typescript")` exposes only its version and binary path).
`@nestjs/swagger` 12 declares a `typescript ^5.5.0 || ^6.0.0` peer because
its compiler plugin walks the AST through that API.

## Decision

- The `typescript` catalog entry is on 7. `tsc` type-checks every package
  and builds the API, with `experimentalDecorators` and
  `emitDecoratorMetadata` unchanged.
- The Swagger compiler plugin is not used: `nest-cli.json` declares no
  plugin and OpenAPI metadata comes from explicit decorators. The
  `@nestjs/swagger>typescript` peer is therefore allowed to be 7 in
  `pnpm-workspace.yaml`.

## Consequences

- A tool that imports the TypeScript compiler API (the Swagger or a
  custom transformer plugin, a codemod) does not work. Adding one means
  installing TypeScript 6 next to it or reverting this decision.
- Remove the `peerDependencyRules` entry once `@nestjs/swagger` accepts 7.
