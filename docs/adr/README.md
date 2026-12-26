# Architecture Decision Records

Short records of the decisions that shape this template: context,
decision, consequences. A superseded record stays in place and links to
its replacement. A new record takes the next number and a line below.

| #    | Decision                                                                                                        |
| :--- | :-------------------------------------------------------------------------------------------------------------- |
| 0001 | [Bootstrap every project from this template, on Node 26 LTS](0001-template-stack-on-node-26.md)                 |
| 0002 | [Each API module is split into domain, application, infrastructure and presentation](0002-hexagonal-modules.md) |
| 0003 | [Expected failures are typed `Result` values, exceptions are for bugs](0003-expected-failures-as-results.md)    |
| 0004 | [API files import each other through a `#src/*` subpath import](0004-src-subpath-imports.md)                    |
| 0005 | [Values are parsed once at the boundary into branded types](0005-parse-at-the-boundary.md)                      |
| 0006 | [The persistence adapter is chosen explicitly with `PERSISTENCE`](0006-explicit-persistence-adapter.md)         |
| 0007 | [Secrets come from the environment, settings have defaults in code](0007-secrets-and-settings.md)               |
| 0008 | [Input errors and business errors are different kinds of failure](0008-input-errors-and-business-errors.md)     |
| 0009 | [Every error is an RFC 9457 problem with a stable `type`](0009-problem-details.md)                              |
| 0010 | [Concurrent updates are detected with an aggregate version](0010-optimistic-locking.md)                         |
| 0011 | [Tests are behaviour scenarios through a system under test](0011-behaviour-scenarios.md)                        |
| 0012 | [Rules a tool can check live in the tool, not in prose](0012-checkable-rules-live-in-tools.md)                  |
| 0013 | [A module does not import another module](0013-modules-do-not-import-each-other.md)                             |
| 0014 | [The web app follows the same architecture rules as the API](0014-web-follows-the-api-architecture.md)          |
| 0015 | [Only the UI knows the texts and the language](0015-only-the-ui-knows-the-texts.md)                             |
