# ADR-0011: Structured logs, read in a local Grafana

- **Date:** 2026-12-21
- **Status:** Accepted; its Docker section is superseded by [ADR-0012](0012-run-in-production-in-containers.md), and its doubts about running on a server by [ADR-0015](0015-run-grafana-on-the-server-too.md)
- **Deciders:** DFedizko

## Context

The bot trades real coins on its own, so its logs are the only account of why it bid, lost, left or failed. Plain-text sentences can't answer questions such as "which bids did CSGOEmpire refuse, and what did it reply?" without reading everything.

Three forces shape the decision. Bidding is the core and its edge is speed ([ADR-0002](0002-synchronous-buses-for-the-core.md)), so logging must never slow a bid. The logs hold account and trading data, and CSGOEmpire's and Steam's payloads carry secrets, so nothing may leak. And the bot runs as one process on the user's computer, so anything we add must be small to run and safe to switch off.

This record covers two decisions: how the bot writes logs (BC-58, which shipped without an ADR) and how a person reads them (BC-61).

## Decision

### Writing: structured logs with Pino

We will write one JSON object per line with **Pino**, behind our own `Logger` port (`src/packages/application/logger.ts`). Only `src/packages/external/` knows Pino.

- **Events, not sentences.** Every line has a stable `event` name taken from a catalogue (`*.log-events.ts`, one per context or package), and its data goes in fields. A name or a field can be searched, counted and drawn; a sentence can't.
- **Levels have one meaning each.**
    - `debug`: detail for an investigation (every HTTP call that succeeded, every rejected item).
    - `info`: a business step that happened (a bid placed, a delivery accepted). This is the default.
    - `warn`: something was refused or failed, and the bot handles it (a refused bid, a retry).
    - `error`: an outcome is lost or unknown, or a person may have to act. An `alert` field marks the lines that need a person.
- **Correlation through `AsyncLocalStorage`.** The command bus opens a context with a `traceId`, a `spanId` and the command's own ids (`accountId`, `depositId`, `tradeId`...), and every line written inside it carries them. No use case passes ids around for logging.
- **One wide event at the end.** `auction.finished` and `delivery.finished` summarize a whole auction or delivery in one line, so most questions need one line instead of a reconstruction.
- **Redaction is mandatory.** Every line goes through `LogRedactor`, which walks the keys and censors secrets at any level down to ten; anything deeper is truncated. We don't use Pino's own wildcard redaction: it cost about 860 µs a line, against about 2 µs for the walk.
- **Two destinations.** JSON goes to stdout (pretty-printed in development) and to a file that rotates daily, `logs/bot.<date>.<n>.log`, with the last 14 files kept. Both are written by a worker thread; if they fail, the logger falls back to stdout.
- **Logging never slows a bid.** From evaluating an item to placing the bid took 238 µs on average with a no-op logger and 259 µs with Pino at `info`.

### Reading: Grafana, Loki and Alloy over the files

We will read the logs in **Grafana**, on the same computer. **Alloy** tails the log files and sends each line to **Loki**, which Grafana queries. `bun run observability:up` and `bun run observability:down` start and stop them.

- **The files are the interface.** The bot doesn't know Loki exists. It writes the same files whether the stack runs or not, and starts and trades exactly the same without it.
- **Everything is local.** Only Grafana publishes a port. Loki and Alloy sit on a network with no way out, and usage reports and update checks are off.
- **Everything is code.** The Compose file, the configuration, the data source and the dashboards live in `src/packages/external/observability/`, beside the adapter that checks whether Grafana is running. Dashboards are changed in the repository, not in the browser. A test fails when a dashboard queries an event that no catalogue has.
- **Few labels.** Only `service`, `severity` and `filename` are labels. `filename` has one value a day, and is needed: Loki refuses lines that arrive far out of order within one stream, which is what reading several days at once produces. Ids and the event name are structured metadata, because a label with a new value for each deposit would create a stream for each deposit.
- **Loki keeps 14 days**, like the files. Lines carry their own `time`, not the time they were read.
- **Loki also searches lines it hasn't flushed yet, whatever their age** (`query_store_max_look_back_period: -1ns`). By default, older lines read on the first start stay invisible until they are flushed.

The alternatives:

| Alternative                          | Why not                                                                                                                                                     |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jq` only                            | Free and still available, but it draws nothing over time and every question starts from zero                                                                |
| A hosted APM                         | The best tools and alerts, but trading data would leave the computer, and it costs money or an account                                                      |
| Exporting OpenTelemetry from the bot | Gives real traces, but puts a client, its buffers and its failures inside the trading process. The files already hold what we need, and we can add it later |

### Docker: optional local tools only

This is the first use of Docker in the repository. **Docker runs optional local tools, and nothing else.** The bot and the frontend still run directly on Bun, and nothing in the trading flow may depend on a container. For every container:

- its image has an exact version, never `latest`, with a health check and a memory limit;
- its ports are published on `127.0.0.1` only;
- no password or token is in the repository. Grafana needs no login, as a Viewer who may explore logs, and has no admin user;
- the bot's files are mounted read-only.

### The startup lines

At every start the bot prints where its server is, its docs when it serves them, and Grafana when it answers. They are for a person reading the terminal, not log events, so they go through a `Terminal` port straight to stdout and never through the `Logger`. The composition root decides what to print, because only it knows what is bound. The Grafana check sits behind the `ObservabilityProbe` port, gives up after one second and runs without anything waiting for it.

## Consequences

- Any question about a bid, an auction or a delivery can be answered by filtering on an event or an id, now or up to 14 days back.
- Renaming an event or a field is a breaking change for the dashboards. The test covers event names, not fields.
- The stack takes about 450 to 650 MB of memory, most of it Grafana, and up to 1.9 GB at its limits. It is also one more thing to update by hand, since versions are pinned.
- While Docker is off, Grafana shows nothing. The bot keeps writing its files, and Alloy catches up from where it stopped at the next start. Files deleted by the 14-day rotation in the meantime are never seen.
- Anyone with access to this computer can read the logs in Grafana without a password, as they already can in the files.
- In production, stdout is JSON except for the startup lines, so a program must read the log files, which stay pure JSON, not stdout.
- `viewers_can_edit`, the setting that lets a Viewer explore logs, is deprecated in Grafana. When an upgrade removes it, anonymous users will need the Editor role.
- The stack isn't ready for a server: there is no login and no TLS.

We will revisit this decision if we choose an APM, run the bot on a server, or need traces or alerts that logs can't give.
