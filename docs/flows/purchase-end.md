# End of a purchase

CSGOEmpire closes the purchase, so the bot settles the reserved money.

| Starts when                                                           | Repeats          | Stops when                       |
| --------------------------------------------------------------------- | ---------------- | -------------------------------- |
| `trade_status` brings a final status for a purchase (also at startup) | Once per message | Every context handled the ending |

```mermaid
sequenceDiagram
    autonumber
    participant E as CSGOEmpire
    participant D as Delivery
    participant B as Bidding
    participant T as Trade records
    participant A as Activity
    E->>D: trade_status with a final status
    opt completed or cancelled
        D->>D: EndPurchaseCommand
        D-)B: PurchaseEndedEvent
        B->>B: SettleReservationCommand
        Note over B: completed spends the money, cancelled gives it back
        B->>B: EndParticipationsCommand (won)
        D-)T: PurchaseEndedEvent
        T->>T: RecordPurchaseCancellationCommand, only if cancelled
        D-)A: PurchaseEndedEvent
        A->>A: RecordPurchaseStepCommand
    end
    D->>D: StopDeliveryTrackingCommand
    D-)D: DeliveryTrackingStoppedEvent, if it was being tracked
```

## Good to know

- A disputed purchase only stops the tracking. Its money stays reserved until CSGOEmpire completes or cancels it.
- If this message is lost, [account-sync](account-sync.md) fixes the balance and [trade-records-reconciler](trade-records-reconciler.md) fixes the record.

**Code:** `src/contexts/delivery/application/end-purchase/`, `src/contexts/trading/bidding/application/settle-reservation/`
