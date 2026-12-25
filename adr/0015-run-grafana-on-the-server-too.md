# ADR-0015: Run Grafana on the server too

- **Date:** 2026-12-25
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

The bot runs on a server ([ADR-0012](0012-run-in-production-in-containers.md)), so the production logs are there. Grafana ran only on the user's computer, and couldn't see them unless someone copied the files.

ADR-0012 kept Grafana local to save memory. Since then we measured it: the server has plenty of free memory, and the whole stack uses about 390 MB, less than the 450 to 650 MB in ADR-0011, with limits that add up to 1.9 GB.

[ADR-0011](0011-structured-logs-read-in-a-local-grafana.md) says the stack isn't ready for a server, because it has no login and no TLS. That is a reason not to make it public, not a reason to keep it off the server.

This record replaces only the point "Grafana stays local" of ADR-0012, and those doubts in ADR-0011. The rest of both still holds.

## Decision

We will run Grafana, Loki and Alloy **on the production server too**, to read the production logs where they are written.

- **One Compose file for both places.** The server uses the same `src/packages/external/observability/compose.yaml` as development, so the dashboards and settings are the same.
- **Each deploy starts or updates it, after the bot.** A problem in Grafana never stops the bot's update.
- **It only reads the log files.** They are mounted read-only, and the bot works the same without the stack.
- **It is never public.** Grafana has no login, so it is reached only through a private connection. A public address would need the app's sign-in in front of it, and is a new decision.

The alternatives:

| Alternative                            | Why not                                                            |
| -------------------------------------- | ------------------------------------------------------------------ |
| Copying the logs to the local Grafana  | A manual step before every question, and the answer is already old |
| A separate Compose file for the server | Two descriptions of the same stack, which would drift apart        |

## Consequences

- Any question about production can be answered from the live logs, without copying files.
- The local stack still works the same way, and shows only the logs of development.
- The server gives up about 390 MB of memory, and up to 1.9 GB at the limits.
- A change inside Loki's or Alloy's settings needs a manual restart of that container, because Compose doesn't notice a change inside a mounted file. Dashboards reload by themselves.
- Anyone who can open the private connection can read the logs without a password.

We will revisit this decision if Grafana needs a public address, or if the server runs short of memory.
