# Deposit status updates

Each status that CSGOEmpire reports for a listed item, and what the bot does with it.

| Starts when                                             | Repeats          | Stops when                                       |
| ------------------------------------------------------- | ---------------- | ------------------------------------------------ |
| `trade_status` arrives over the WebSocket for a deposit | On every message | The status is handled and the reconciler has run |

```mermaid
flowchart LR
    WS[trade_status WebSocket message] --> Track[TrackDepositUpdateCommand]
    Track --> Status{Status}
    Status -- Processing --> Listed([ItemDepositedEvent])
    Listed --> RL[RecordListingCommand]
    Status -- Completed but reversible --> Reversible([DepositReversibleEvent])
    Reversible --> RW[RecordReversalWindowCommand]
    Status -- Credited --> Credited([DepositCreditedEvent])
    Credited --> RC[RecordCreditCommand]
    Credited --> Sync[ResynchronizeAccountCommand]
    Status -- Cancelled, timed out, disputed or reversed --> Ended([DepositEndedEvent])
    Ended --> RE[RecordDepositEndingCommand]
    Status -- Timed out, disputed, reversed, or timed out but reversible --> Alert[Alert the owner]
    Status -- Unknown --> Unknown[Alert the owner once]
    Status -- Any other --> Nothing[Nothing]
    Track -- after every message --> Reconciler[Deposit reconciler]
    Reconciler -- the item was sold --> Sold([ItemSoldEvent])
```

Each event above also runs `RecordSaleStepCommand` in the activity context, for the live page.

## Good to know

- A sale (status "Sending") isn't handled by the status itself: the [deposit-reconciler](deposit-reconciler.md) right after it publishes `ItemSoldEvent`. So a lost message and a received one follow the same path.
- `DepositCreditedEvent` is published once per deposit, unless publishing fails.
- One status that fails is logged, and the others in the same message go on.

**Code:** `src/contexts/trading/deposit/application/track-deposit-update/`, `external/di/deposit-status-strategy.bindings.ts`
