# trade-records

The **trade-records** supporting bounded context keeps the full story of every trade, from the purchase to the credit, and the metrics that come from it (profit, return, cycle time, daily and annualized return, phase durations). It is **event sourced** ([ADR-0010](../../../adr/0010-event-sourcing-in-trade-records.md)): the stream of its own domain events is the source of truth, and the `trade_records` table is a projection of it.

## Responsibilities

- Open one **trade record** per bought item (origin `bot`), per purchase found only in CSGOEmpire's history (origin `manual`), or per listed item whose purchase it never saw (origin `unknown`), and follow it through `bought → receiving → trade_locked → tradable → listed → sold → reversible → credited`, with the side exits `cancelled`, `disputed` and `reversed`.
- Record each fact the other contexts announce, once, in order: a duplicate records nothing, a fact that comes too early is refused and retried.
- Compute the metrics as domain rules, and project them with the record.
- Never slow the bot down: listeners only enqueue, a worker records.
- **Reconcile** with CSGOEmpire's read-only history (`GET /user/transactions`, `GET /trading/user/trade/{id}/{type}`) at startup, every 10 minutes and 30 seconds after a lost connection returns: record the purchases, their percentage above recommended, receipts, purchase reversals and sale steps up to the credit that no event announced, through this context's own commands. The same run reads the active trades once and records the listings and sale steps that no message brought, and never a sale that its buyer didn't accept.
- Serve the read side: a paginated, filtered and sorted list of records (optionally with their daily and annualized returns), one record with its timeline, and HTTP routes to set an unknown cost and write notes.
- Rebuild the `trade_records` projection from the event store (`bun run trade-records:rebuild`).

Out of scope: anything that acts on CSGOEmpire or Steam. **This context is read-only towards them**: it never bids, buys, deposits, sends, accepts, cancels or changes anything there.

## Ubiquitous language

| Term                          | Meaning                                                                                                                                                                                 |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trade record                  | The event-sourced aggregate: one item's trade for one account, identified by a `TradeRecordId` (UUIDv7).                                                                                |
| Fact                          | Something another context announced (a purchase confirmed, an item deposited, a deposit credited), with a stable **fact key** and when it happened.                                     |
| Fact key                      | `purchase:<id>:<step>`, `deposit:<id>:<step>` or `record:<id>:<step>:<at>` (a person's edit). The record remembers every key it applied; the same key twice records nothing.            |
| Stream                        | The ordered events of one trade record, versioned from 1. Appends expect the current version (optimistic concurrency).                                                                  |
| Projection                    | The `trade_records` row of a record, written in the same transaction as its events and rebuildable from them.                                                                           |
| Upcaster                      | A function that turns a stored event of an old schema version into the next version's shape, on read.                                                                                   |
| Origin                        | `bot` (the bot bought it), `manual` (bought by hand: found only in CSGOEmpire's history), `unknown` (first seen when listed).                                                           |
| Coin cents                    | Every amount, as CSGOEmpire's integer coin cents. Never floats, never another currency.                                                                                                 |
| Above recommended at purchase | The signed percentage over the recommended price that CSGOEmpire reported for the purchase, in basis points (negative is below). `null` when unknown; never calculated from the cost.   |
| Phase                         | The phase or gem of a Doppler or Gamma Doppler, read from the end of the item's name.                                                                                                   |
| Described                     | The fact `purchase:<id>:described`, recorded at most once as `trade_record.item_described`, with the item's fade, blue, stickers, charms and phase.                                     |
| Inspected                     | The fact `purchase:<id>:inspected`, recorded at most once as `trade_record.item_inspected`, with the pattern number, exact float and paint index `delivery` read from Steam.            |
| Reconciler                    | `TradesReconciler`: reads CSGOEmpire's history since the account's cursor and enqueues the missing facts.                                                                               |
| Active trades reconciler      | `ActiveTradesReconciler`: reads CSGOEmpire's active trades once per run, then fills the missing trade lock ends and repairs open sales and unknown listings (`MissedSalesReconciler`).  |
| Sync cursor                   | `trade_record_sync_cursors`: per account, the time up to which the history was reconciled. It never passes a purchase or sale still pending, unpaid or of unknown status on CSGOEmpire. |
| Timeline                      | A record's events, in the order they were recorded, as the detail route shows them.                                                                                                     |
| Failed fact                   | A fact whose command still failed after its retries, kept in `trade_record_failed_events` and alerted (error-level log with the `alert` field).                                         |

## Rules

- Domain events are named `trade_record.*`, carry the fact key and only primitives, and are the aggregate's decisions, never copies of integration events.
- Times are carried as the marketplace or Steam reported them; never record a time computed from an assumed duration. An unknown time stays `null`. The 7 and 8 day windows only check a credit's date and decide when a credit is late.
- A fact is dated with the time CSGOEmpire or Steam reported (`reportedAt`) when its event carries one: the purchase's `created_at`, the deposit's `updated_at` (the sale's is the active deposit's `updated_at` when the bot announced it), and Steam's offer `time_updated` for the buyer's acceptance and an offer cancelled by someone else. A fact the bot itself causes (the receipt it marks, a sale offer it cancels) carries none and is dated when the bot published it, which is when it happened. The reconciler dates each fact with its time in CSGOEmpire's history. The sale is the one step whose two dates differ: live, it is when the buyer bought (the deposit's `updated_at` at `Sending`); reconciled, it is when the seller clicked send (`metadata.seller_clicked_send_at`), because CSGOEmpire's history keeps no buy time. Both fall between the listing and the reversal window.
- No return while the cost is unknown; profit is final only once credited; a cancelled, disputed or reversed trade has no profit and no return.
- A record holds one float, the best known: the rounded one the marketplace sent, replaced by the exact one when an inspection brings it. Each event keeps the float it announced. A pattern number or paint index an inspection didn't find stays `null`.
- When a trade lock ends, by its time or because the item was listed first, announce it once (`TradeLockEnded`), only if the item isn't inspected yet and its Steam offer is known.
- An event shape change gets a new schema version and an upcaster; stored events are never rewritten.
- Reuse the generic event-sourcing building blocks in `src/packages/` and never re-implement them: `EventSourcedAggregateRoot` and `Fact` (with `EmptyFactKeyError`) in `building-blocks/`, `EventUpcaster` and `UpcasterRegistry` in `infrastructure/event-sourcing/`, and the deferred-command and conflict-retry pieces listed in ADR-0010. This context owns only its fact key formats, its aggregate, events, evolution and upcasters (registered in `external/di/`).
- Listeners extend `DeferredCommandListener` and only enqueue one of this context's commands; only those commands change a record. Handlers are plain use cases (load, decide, save) that depend only on the repository port, plus `TradeLockEndAnnouncer` (called after the save) where a trade lock can end; conflicts are retried by `RetryOnConflictCommandBus`, bound as this context's command bus, and a record not found yet throws `TradeRecordNotFoundError` so the worker retries it with backoff.
- The reconciler records a credit only when CSGOEmpire shows the deposit as paid (`Completed` or `Credited`), or, when the deposit can't be found, never before a known window ends. When the invoice's date can't be the credit's (it may be the sale's), it uses the deposit's completion time, else the time of the read.
- The reconciler matches a credit to its record by the Steam asset id recorded at listing: CSGOEmpire's deposit invoices carry no deposit id. A credit no record holds is alerted (once per process) and skipped, never guessed.
- The reconciler opens no `manual` record for a purchase whose bot fact sits unresolved in `trade_record_failed_events`: that fact must be replayed instead, and the account's sync cursor reset before the purchase, or its receipt and credit are never reconciled. A bot purchase missed while the bot was down can't be told from a manual one with CSGOEmpire's data, so it is recorded as `manual`.
- Amounts in the read side stay coin cents; the annualized return is always derived from the stored daily return with `CycleReturn.ofDaily`, never a second formula.
- Never log secrets. Alerts are error-level `Logger` events with the field `alert: "trade-record"` (`TRADE_RECORD_ALERT`). A late credit (at most once a day per deposit) and an unknown invoice status (once per invoice and status) are alerted, counted while the process runs, and an alert never changes a record.
- Every saved fact is logged once, after its commit, by the events DAO's logging decorator; never log it elsewhere.

## Folders

- `domain/trade-record/`: the `TradeRecord` aggregate, its id, status lifecycle, origin, state and evolution (how each event changes the state), events (`events/`) and errors (`errors/`).
- `domain/trade-metrics/`: `Profit`, `Return`, `CycleTime`, `CycleReturn` and `TradeMetrics`, computed from a record's state.
- `application/<record-x>/`: one folder per fact: its command, handler and the listener that enqueues it.
- `application/reconcile-trades/`: the reconciler, the trade history gateway, the sync cursors DAO contract and the rules finding the missing facts.
- `application/list-trade-records/`, `application/get-trade-record/`: the queries, their responses and their DAO contracts; `set-cost/`, `write-notes/`, `rebuild-projection/`: the person's commands.
- `application/`: the repository contract (`findBy…` returns undefined, `getBy…` throws `TradeRecordNotFoundError`), the not-found error and the fact keys.
- `infrastructure/`: DAO contracts (`daos/`), the event-sourced repository (`repositories/`), event, projection and reading mappers (`persistence/`), the projection rebuilder (`projections/`), the `DeferredCommandFailures` adapter that keeps failed facts and alerts (`queue/`), the CSGOEmpire history contracts and their paced reads, which stop at a 429 (`http/csgoempire/`), the history gateway (`gateways/`), the HTTP controllers and the reconciliation schedule (`controllers/`), and the route docs (`docs/`).
- `external/`: Drizzle schemas (`persistence/`), Drizzle DAOs (`daos/`), the CSGOEmpire history client (`http/csgoempire/`), the route zod schemas (`validation/`), and the DI modules and bindings (`di/`).
