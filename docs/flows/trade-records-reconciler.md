# Trade records reconciler (reconciler)

Compares our records with CSGOEmpire's transaction history and adds the facts we missed.

| Starts when                                                            | Repeats                                    | Stops when    |
| ---------------------------------------------------------------------- | ------------------------------------------ | ------------- |
| The bot starts, or the connection with CSGOEmpire returns (30 s later) | 10 min after the end of each scheduled run | The bot stops |

```mermaid
sequenceDiagram
    autonumber
    participant J as Timer
    participant R as Reconciler
    participant E as CSGOEmpire
    participant Q as Deferred queue
    Note over J: startup, 10 min after a run, or 30 s after<br/>MarketConnectionChangedEvent (connected again)
    J->>R: run
    R->>R: schedule the trade locks that end soon
    R->>E: read the history since the last run
    R->>R: log each invoice once and alert about unknown ones
    R->>Q: missing purchase facts
    Note over Q: RecordPurchaseCommand, RecordReceiptCommand,<br/>RecordAboveReferenceCommand,<br/>RecordPurchaseCancellationCommand,<br/>RecordPurchaseReversalCommand
    R->>Q: missing sale facts
    Note over Q: RecordSaleCommand, RecordDeliveryCommand,<br/>RecordReversalWindowCommand,<br/>RecordCreditCommand, RecordDepositEndingCommand
    R->>Q: wait until every fact is handled
    R->>R: save how far the history was read
    R->>E: read the active trades, once
    R->>Q: RecordTradeLockEndCommand, for locks without an end
    opt the history was read
        R->>E: look up each open sale whose status is behind
        R->>Q: the missing steps of that sale
        Note over Q: RecordSaleCommand, RecordDeliveryCommand,<br/>RecordReversalWindowCommand, RecordDepositEndingCommand
        R->>Q: RecordListingCommand, for listings no record knows
    end
    R->>R: schedule the trade locks again
    R->>R: check the late credits
    R->>J: run again in 10 min
```

## Good to know

- One run at a time: a run asked for during another starts right after it.
- A sale that the buyer never accepted gets no sale and no profit.
- It doesn't repair a missed reversal of a sale that was already accepted.
- The first run ever reads the last 30 days.
- A purchase still not received after 1 day is looked up on its own.
- A credit still awaited holds the reading point back, so the next run reads it again.
- Each part fails alone: an error is an alert, the other parts still run, and the next run is always scheduled.

**Code:** `src/contexts/trade-records/infrastructure/controllers/trade-reconciliation.startup.ts`, `application/reconcile-trades/`

**Its parts:** [trade-lock-end](trade-lock-end.md), [late-credits-alert](late-credits-alert.md)
