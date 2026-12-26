# 12. Rules a tool can check live in the tool, not in prose

- Status: accepted
- Date: 2026-12-26
- PR: #7, #10

## Context

The layers, the `#src/*` imports, the parameter limit and the scenario names
were only written in Markdown. Nothing failed when a human or an agent broke
them, and a rule written in two places drifts.

## Decision

- A rule a tool can check is a Biome rule at the `error` level. Its message
  says what to do instead and names the ADR that explains why. Warnings fail
  the check too.
- `tooling/biome-config/architecture.json` holds these rules. Native Biome
  rules come first; the others are GritQL plugins in
  `tooling/biome-config/rules`, one file per rule.
- Layer rules are plugins rather than `noRestrictedImports`: a Biome
  `override` replaces a rule's options instead of merging them, so one layer's
  list would silently drop another's. Plugins add up.
- `noFloatingPromises` and `noImportCycles` analyse the whole project, and
  Biome starts that analysis only when the root configuration enables such a
  rule. They live in `tooling/biome-config/biome.json`, which the root extends.
- Each plugin has scenarios of refused and accepted code in
  `tooling/biome-config/test`, because a broken pattern reports nothing.
- An exception that comes from the framework (NestJS injects by position) is
  an `override`. An isolated one is a `biome-ignore` with its reason.
- Git hooks give early feedback and can be skipped; CI is the gate.

## Consequences

- An agent reads the rule when it breaks it, instead of having to remember it.
- Prose keeps only what needs judgement: naming, YAGNI, comments, the quality
  of a scenario.
- Plugins see direct static imports only: neither transitive dependencies nor
  a dynamic `import()`.
