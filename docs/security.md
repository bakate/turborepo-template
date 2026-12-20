# Security

The template ships a sample `todos` API: no accounts, no personal data, one
secret (`DATABASE_URL`) and no outbound request. Its attack surface is the
todos endpoints, the health checks, the API documentation and the static
frontend. This note maps each risk of the
[OWASP Top 10 (2025)](https://owasp.org/Top10/2025/) to what the template
does about it, and what a project built on it must add.

## OWASP Top 10 (2025)

| Risk                                       | Status                 | Measure                                                                                                                                                                                                                                                                                                   |
| :----------------------------------------- | :--------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A01 Broken Access Control                  | Not covered, by design | No user, role or ownership: every caller may create and complete any todo. A project adds authentication and an authorization check per use case. The API makes no outbound request, so it cannot be used for SSRF. CORS is off unless `CORS_ORIGIN` names one allowed origin.                            |
| A02 Security Misconfiguration              | Covered                | Helmet sends its default security headers; only `/api/docs` gets a looser Content Security Policy, for Scalar's CDN scripts. The configuration is a Zod schema checked at startup, so a bad variable stops the process, and production refuses in-memory persistence (ADR 0006, ADR 0007).                |
| A03 Software Supply Chain Failures         | Partly covered         | `pnpm install --frozen-lockfile` in CI, one Node version enforced by `engineStrict` (ADR 0001), the PostgreSQL image pinned to a minor tag in Compose and CI (pulled in CI from AWS's public mirror of Docker Hub's official image), and a CI token limited to `contents: read`.                          |
| A04 Cryptographic Failures                 | Not applicable         | No password, token or personal data is stored. The database URL comes from the environment only and a configuration error never echoes it. HTTPS is terminated by the host.                                                                                                                               |
| A05 Injection                              | Covered                | Every query goes through Drizzle, which sends parameters separately from SQL. Input is parsed by Zod at the boundary (ADR 0005). The caller's `X-Request-Id` is reused only when it is 1 to 128 characters of `[A-Za-z0-9._-]`, so it cannot inject into the logs.                                        |
| A06 Insecure Design                        | Covered                | Invariants live in the domain; expected failures are typed `Result` values with stable problem types (ADR 0003, ADR 0009). Concurrent updates cannot overwrite each other (ADR 0010). Abuse is bounded: titles of 120 characters, pages of 100 todos, and a configurable rate limit (`API_RATE_LIMIT_*`). |
| A07 Authentication Failures                | Not applicable         | No authentication: the template has no accounts or sessions.                                                                                                                                                                                                                                              |
| A08 Software or Data Integrity Failures    | Covered                | JSON is parsed then validated before use. The generated OpenAPI document and frontend types are checked against the code in CI (`check:api-contract`). Migrations are committed SQL, reviewed like code.                                                                                                  |
| A09 Security Logging and Alerting Failures | Partly covered         | Structured pino JSON logs with a request id, returned in `X-Request-Id`. Only the method, URL and status of a request are logged: headers, cookies and bodies stay out. A server error is logged with its stack. No alerting.                                                                             |
| A10 Mishandling of Exceptional Conditions  | Covered                | A global filter turns every error into an RFC 9457 problem; an unexpected one is a generic 500 whose message and stack never reach the response, and a parser error never quotes the body (ADR 0009).                                                                                                     |

## Known limits

- GitHub Actions are pinned to a major tag (`actions/checkout@v7`), not a commit SHA, and
  there is no dependency audit or Dependabot configuration yet.
- The rate limit counts per process, in memory: with several instances the
  effective limit multiplies. Behind a proxy, `req.ip` is the proxy's
  address until Express `trust proxy` is set, so every client shares one
  bucket.
- The API documentation at `/api/docs` is public.
- There is no handler for an error outside a request (unhandled rejection):
  Node's default applies and the platform must restart the process.
