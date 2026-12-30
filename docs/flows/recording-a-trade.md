# Recording a trade

Every step of a purchase and a sale becomes a fact in the trade records.

| Starts when                                       | Repeats                                                                             | Stops when                             |
| ------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------- |
| Another context publishes one of the events below | 10 attempts: 2 s after the first, then twice as long each time, about 17 min in all | The fact is saved, or attempt 10 fails |

```mermaid
sequenceDiagram
    autonumber
    participant O as Other contexts
    participant Q as Deferred queue
    participant T as Trade records
    participant S as Database
    O-)Q: event
    Q->>T: its command, one at a time
    T->>S: load the record, add the fact and save it with its projection
    alt saved
        S-->>Q: next command
    else failed
        Q->>Q: try again later, without blocking the others
        Q->>S: after attempt 10, keep it in trade_record_failed_events
        Q->>Q: alert the owner
    end
```

| Order  | Event heard                                                  | Command                             | Fact saved                                                                                    |
| ------ | ------------------------------------------------------------ | ----------------------------------- | --------------------------------------------------------------------------------------------- |
| 1      | `PurchaseAttemptedEvent`                                     | `RecordPurchaseAttemptCommand`      | None: it only remembers that the bot tried                                                    |
| 2      | `PurchaseConfirmedEvent`                                     | `RecordPurchaseCommand`             | `TradeRecordOpenedEvent`, `TradeRecordItemDescribedEvent`, `TradeRecordReceivingStartedEvent` |
| 3      | `ItemReceivedEvent`                                          | `RecordReceiptCommand`              | `TradeRecordReceivedEvent`                                                                    |
| 3      | `PurchaseEndedEvent`, only if cancelled                      | `RecordPurchaseCancellationCommand` | `TradeRecordCancelledEvent`, or `TradeRecordReversedEvent` after the receipt                  |
| 3 or 4 | `ItemInspectedEvent`                                         | `RecordInspectionCommand`           | `TradeRecordItemInspectedEvent`                                                               |
| 4      | None: the timer of [trade-lock-end](trade-lock-end.md)       | `EndTradeLockCommand`               | `TradeRecordUnlockedEvent`                                                                    |
| 5      | `ItemDepositedEvent`                                         | `RecordListingCommand`              | `TradeRecordListedEvent`, or `TradeRecordRelistedEvent`                                       |
| 6      | `ItemSoldEvent`                                              | `RecordSaleCommand`                 | `TradeRecordSoldEvent`                                                                        |
| 7      | `SaleOfferAcceptedEvent`                                     | `RecordDeliveryCommand`             | `TradeRecordDeliveredEvent`                                                                   |
| 7      | `SaleOfferCancelledEvent`, `DepositEndedEvent`               | `RecordDepositEndingCommand`        | `TradeRecordListingCancelledEvent`, `TradeRecordDisputedEvent` or `TradeRecordReversedEvent`  |
| 8      | `DepositReversibleEvent`                                     | `RecordReversalWindowCommand`       | `TradeRecordReversalWindowStartedEvent`                                                       |
| 9      | `DepositCreditedEvent`                                       | `RecordCreditCommand`               | `TradeRecordCreditedEvent`                                                                    |
| Any    | None: found by the [reconciler](trade-records-reconciler.md) | `RecordAboveReferenceCommand`       | `TradeRecordAboveReferenceReportedEvent`                                                      |

## Good to know

- Each fact has a key, so the same event twice is saved once.
- The queue lives in memory. What a restart loses, the [trade-records-reconciler](trade-records-reconciler.md) looks for in CSGOEmpire's history.

**Code:** `src/contexts/trade-records/application/record-*/`, `src/packages/infrastructure/deferred-command/`
