# 10. Concurrent updates are detected with an aggregate version

- Status: accepted
- Date: 2026-12-01
- PR: #3

## Context

`save` was an upsert: two requests reading the same todo and writing it
back both succeeded, the second silently overwriting the first (lost
update). On a booking domain, that is two people taking one slot.

## Decision

- The aggregate carries a `version`, starting at 1. The domain never
  changes it; only repositories move it.
- The repository port splits `save` into `add` (insert) and `update`.
  `update` runs `UPDATE ... SET ..., version = version + 1 WHERE id = $1
  AND version = $2` and returns a typed `TODO_CONCURRENT_MODIFICATION`
  failure when no row matched.
- The failure is answered as `409 todo/concurrent-modification`: the client
  reloads and decides again.
- The in-memory adapter applies the same check.

## Consequences

- No lock is held between read and write, and no transaction spans the use
  case: conflicts are rare and cheap to retry.
- A rule spanning several aggregates (no double booking across missions)
  needs more: a unique constraint, a serializable transaction or a single
  aggregate owning the rule.
