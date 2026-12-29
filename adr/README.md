# Architecture Decision Records

This folder records the significant architecture decisions of the bot (`src/`), one decision per file, following Michael Nygard's ADR format.

## Conventions

- File name: `NNNN-short-title-in-kebab-case.md`, numbered in sequence (`0001`, `0002`, ...). Numbers are never reused. The frontend keeps its own records in `web/adr/`.
- An ADR is immutable once accepted. To change a decision, write a new ADR that supersedes it, and set the old one's status to `Superseded by ADR-NNNN`.
- Dates use ISO 8601 (`YYYY-MM-DD`): the day the decision was made.

## Template

```markdown
# ADR-NNNN: <Title>

- **Date:** YYYY-MM-DD
- **Status:** Proposed | Accepted | Deprecated | Superseded by ADR-NNNN
- **Deciders:** <who made the decision>

## Context

<The forces at play: the problem, constraints and facts that make a decision necessary.>

## Decision

<The decision, stated in full sentences, in active voice: "We will ...".>

## Consequences

<What becomes easier or harder, what we accept, and what would make us revisit the decision.>
```

## Index

| ADR                                                           | Title                                                  | Date       | Status                                  |
| ------------------------------------------------------------- | ------------------------------------------------------ | ---------- | --------------------------------------- |
| [0001](0001-keep-in-memory-repositories.md)                   | Keep in-memory repositories for now                    | 2026-11-21 | Superseded by ADR-0009 for wanted items |
| [0002](0002-synchronous-buses-for-the-core.md)                | Synchronous command bus and event bus for the core     | 2026-11-21 | Accepted                                |
| [0003](0003-api-docs-from-validator-schemas.md)               | API documentation generated from the validator schemas | 2026-11-21 | Accepted                                |
| [0004](0004-query-side-query-bus-daos-and-dtos.md)            | Query side: query bus, DAOs and DTOs                   | 2026-11-23 | Accepted                                |
| [0005](0005-catalog-without-a-domain-model.md)                | Catalog without a domain model                         | 2026-11-24 | Accepted                                |
| [0006](0006-selling-on-csgoempire.md)                         | Selling on CSGOEmpire                                  | 2026-11-26 | Accepted                                |
| [0007](0007-contexts-talk-only-through-integration-events.md) | Bounded contexts talk only through integration events  | 2026-12-02 | Accepted                                |
| [0008](0008-fetch-client-for-bymykel-downloads.md)            | Fetch HTTP client for the ByMykel downloads            | 2026-12-09 | Accepted                                |
| [0009](0009-sqlite-and-drizzle-for-persistence.md)            | SQLite and Drizzle for persistence                     | 2026-12-09 | Accepted                                |
| [0010](0010-event-sourcing-in-trade-records.md)               | Event sourcing in trade-records                        | 2026-12-09 | Accepted                                |
| [0011](0011-structured-logs-read-in-a-local-grafana.md)       | Structured logs, read in a local Grafana               | 2026-12-21 | Superseded in part by ADR-0012 and 0015 |
| [0012](0012-run-in-production-in-containers.md)               | Run in production in containers                        | 2026-12-23 | Superseded in part by ADR-0015 and 0016 |
| [0013](0013-deploy-from-main-with-github-actions.md)          | Deploy from main with GitHub Actions                   | 2026-12-24 | Accepted                                |
| [0014](0014-sign-in-with-google-using-better-auth.md)         | Sign in with Google, using Better Auth                 | 2026-12-25 | Accepted                                |
| [0015](0015-run-grafana-on-the-server-too.md)                 | Run Grafana on the server too                          | 2026-12-25 | Accepted                                |
| [0016](0016-serve-the-web-app-over-https.md)                  | Serve the web app over HTTPS on a public address       | 2026-12-28 | Accepted                                |
| [0017](0017-live-activity-as-a-read-only-context.md)          | Live activity as a read-only context                   | 2026-12-29 | Accepted                                |
