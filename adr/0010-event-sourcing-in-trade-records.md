# ADR-0010: Event sourcing in trade-records

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

The bot buys, receives, lists, sells and gets paid for items across three contexts (`trading/bidding`, `delivery`, `trading/deposit`), but no context keeps the whole story of one trade. We want to know, per item, what it cost, what it sold for, how long each phase took (trade lock, listing, reversal window) and what it returned, and we want to be able to answer questions we haven't thought of yet from the same history.

The facts arrive as integration events from contexts that own them (ADR-0007), sometimes twice, sometimes out of order, and sometimes not at all (a crash between a status change and its event). Recording them must never slow down bidding, which competes in real time. The bot runs as one process on one SQLite database (ADR-0009); there is no broker.

## Decision

We will build a supporting bounded context, `trade-records`, and make it **event sourced**. Only this context is event sourced; the others keep state-based aggregates.

- **Source of truth.** The stream of the `TradeRecord` aggregate's own domain events, stored in the table `trade_record_events` of the same SQLite database, is the source of truth. One stream per trade record, with a version per event and a global position across streams.
- **Domain events are decisions, not copies.** Events are named `trade_record.*` and record what the aggregate decided (`trade_record.listed`, `trade_record.credited`) from a fact, with only primitives and the fact's key. They are not copies of the integration events that carried the facts; each context persists only its own events.
- **Idempotency and order.** Each fact has a stable key (`purchase:<id>:received`, `deposit:<id>:credited`). A fact already recorded records nothing. A fact the lifecycle does not allow yet is refused and retried later.
- **Optimistic concurrency.** An append expects the stream's current version; the event store refuses a concurrent writer with the generic `ConcurrencyConflictError`. Retrying is a cross-cutting concern, not the handlers' job: the generic `RetryOnConflictCommandBus` decorator runs the whole command again (reload, decide, save) a named small number of times. Handlers stay plain use cases: load, let the aggregate decide, save.
- **Inline projection.** The read model `trade_records` is written in the same transaction as the events it reflects, so it is never behind. It can be rebuilt at any time from the events alone; the rebuild must equal the inline result. If projection work ever grows, it can move to an asynchronous projector that keeps a checkpoint (the last global position projected).
- **Never slow the bot down.** trade-records' listeners extend the generic `DeferredCommandListener`: they turn the event into one of trade-records' own commands, enqueue it on a `DeferredCommandQueue` and return. The generic in-process worker dispatches the commands one at a time, retries a failing one with backoff (a fact whose record doesn't exist yet throws not-found and is retried this way), and after the last attempt hands the failure to a `DeferredCommandFailures` port. trade-records implements that port: it stores the fact in `trade_record_failed_events` and logs an error-level `[trade-record-alert]`. No generic code knows a context's table.
- **Lost events.** An integration event lost in a crash is not made reliable with an outbox here. A reconciler (next task) compares the marketplace's history with the records and fills the gaps. If a producer ever needs guaranteed delivery, it gets an outbox in its own tables, never a shared one.
- **Schema versioning.** Each stored event carries a schema version. Old shapes are upgraded on read by upcasters registered per event type and version; stored events are never rewritten. Only version 1 exists today.
- **Generic building blocks live in `packages`.** What any event-sourced context needs, with no trade meaning, lives in `src/packages/`: `EventSourcedAggregateRoot` and the `Fact` value object (a key plus the `Instant` it happened, with `EmptyFactKeyError`) in `building-blocks/`; the `EventUpcaster` contract and `UpcasterRegistry` in `infrastructure/event-sourcing/`; `ConcurrencyConflictError` in `error/`; the `DeferredCommandListener`, `DeferredCommandQueue` and `DeferredCommandFailures` in `application/`; the `RetryOnConflictCommandBus` decorator in `infrastructure/command-bus/`, next to the other command bus implementations; the in-process queue, its `RetryPolicy` and `Timer` port in `infrastructure/deferred-command/`, and the timer adapter in `external/scheduling/`. A new event-sourced context reuses them and never re-implements them. trade-records keeps only what is its own: its fact key formats (built from CSGOEmpire ids), the `TradeRecord` aggregate, its events, its evolution, its upcasters and its failure handling.
- **No snapshots.** A stream holds about 10 to 20 events for its whole life, so loading it is cheap. We will revisit when a stream routinely grows past a few hundred events.
- **Same database, no broker.** Events, projection and failed facts live in the bot's SQLite database, through Drizzle, following ADR-0009's layering.

## Consequences

- We gain a complete, append-only history per trade, metrics recomputable from it, the freedom to add projections later, and an audit trail of every decision with the fact that caused it.
- We pay with more moving parts than a state-based table: an event store, upcasters, a projection mapper, a rebuild path and a queue. Every new event shape needs a schema version and, when it changes, an upcaster.
- Recording is eventually consistent with the rest of the bot: a record lags its facts by the queue's delay, and a fact the queue gave up on waits in `trade_record_failed_events` until it is replayed or reconciled.
- The in-process queue is lost on a crash; the reconciler, not the queue, is what makes the records complete.
- Revisit if the bot moves to several processes or databases (the queue and inline projection assume one process), or if streams grow long enough to need snapshots.
