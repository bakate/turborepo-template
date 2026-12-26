# 15. Only the UI knows the texts and the language

- Status: accepted
- Date: 2026-12-27
- PR: #16

## Context

A project built from this template may use React, Vue or Angular, and often
ships in several languages. Each framework has its own i18n library, so the
template cannot choose one. Texts written in components, machines or gateways
would have to be found again in every project, and a text stored in a machine
stays in the old language when the user switches.

## Decision

- `domain`, `application` and `infrastructure` hold no text. A failure is a
  stable `code`, as in the API (ADR 0009).
- The texts live in a JSON catalogue, `apps/web/src/shared/messages/en.json`,
  read by the UI only. An error text is keyed by its code, so the compiler
  refuses a code with no text.
- The template ships no i18n library. A project installs the one of its
  framework, adds a catalogue per language, and replaces the reads of
  `messages` in its components.
- `domain` and `application` import no UI framework: React, Vue or Angular.

## Consequences

- Changing the framework or adding a language leaves the domain, the machines
  and the gateways untouched.
- `@angular/localize` uses its own format: the catalogue has to be converted.
- The rules on hard-coded texts and on `&&` read JSX only. A project with Vue
  or Angular templates needs the equivalent rules of its own linter.
- `formatDateTime` follows the browser's language. A project with a language
  switch passes the chosen language to `Intl` instead.
