# 13. A module does not import another module

- Status: accepted
- Date: 2026-12-26
- PR: #10

## Context

The layers of a module are isolated (ADR 0002), but nothing said whether a
module may use another one. Direct imports would tie their domains together,
and a change in one would break the other.

## Decision

- Each module is a bounded context. A file of `src/modules/<module>` imports
  neither the domain, the use cases nor the adapters of another module.
- A module that needs another one declares a port in its own
  `application/ports`, in its own terms. Its `<module>.module.ts` binds that
  port to the other module, and is the only file allowed to import it.
- `shared` serves every module and imports none. `schema.ts` is the exception:
  drizzle-kit reads every table from that file.

## Consequences

- A module can be moved, replaced or tested without the others.
- Two modules may describe the same concept with different types, and the
  binding translates between them.
