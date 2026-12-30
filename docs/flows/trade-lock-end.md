# End of a trade lock (timer)

A bought item can't be sold until its trade lock ends. A timer marks the record at that moment.

| Starts when                                                      | Repeats                     | Stops when                                |
| ---------------------------------------------------------------- | --------------------------- | ----------------------------------------- |
| The [trade-records-reconciler](trade-records-reconciler.md) runs | Twice per run, every 10 min | The lock ended and the record is unlocked |

```mermaid
sequenceDiagram
    autonumber
    participant R as Trade records reconciler
    participant E as CSGOEmpire
    participant L as Lock scheduler
    participant Q as Deferred queue
    participant T as Trade record
    participant I as Delivery
    R->>E: read the lock ends of records without one
    R->>Q: RecordTradeLockEndCommand
    Q->>T: TradeRecordLockEndReportedEvent
    R->>L: schedule
    L->>L: find the locks that end in the next 10 min
    Note over L: one timer per lock, at its exact end
    L->>Q: EndTradeLockCommand
    Q->>T: TradeRecordUnlockedEvent
    opt the item isn't inspected yet and its Steam offer is known
        T-)I: TradeLockEndedEvent
        Note over I: InspectItemCommand
    end
```

## Good to know

- A lock that ended while the bot was off is unlocked at once in the next run.
- `TradeRecordLockEndReportedEvent` and `TradeRecordUnlockedEvent` are facts of the record. Other contexts hear only `TradeLockEndedEvent`.
- Listing the item before its timer also unlocks it, and publishes `TradeLockEndedEvent` in the same way.

**Code:** `src/contexts/trade-records/infrastructure/controllers/trade-lock-end.scheduler.ts`, `application/end-trade-lock/`, `application/reconcile-trades/trade-lock-ends.reconciler.ts`
