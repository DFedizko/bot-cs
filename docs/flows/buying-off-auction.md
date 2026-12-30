# Buying an item outside an auction

The item has a fixed price, so the bot buys it at once.

| Starts when                                                 | Repeats           | Stops when                                       |
| ----------------------------------------------------------- | ----------------- | ------------------------------------------------ |
| `new_item` brings an approved item that isn't in an auction | Once per new item | The purchase is made, refused, or not affordable |

```mermaid
sequenceDiagram
    autonumber
    participant E as CSGOEmpire
    participant B as Bidding
    participant T as Trade records
    participant A as Activity
    E->>B: new_item
    B->>B: EvaluateItemCommand
    B-)A: ItemJudgedEvent, then RecordDecisionCommand
    B->>B: ItemApprovedOffAuctionEvent
    B->>B: WithdrawItemCommand
    alt the balance doesn't cover it
        B->>B: warn and stop
    else the balance covers it
        B->>B: reserve the money
        B->>E: buy the item
        E-->>B: purchase made
        B->>B: ItemWithdrawnEvent
        B-)T: PurchaseAttemptedEvent, then RecordPurchaseAttemptCommand
        B-)A: PurchaseAttemptedEvent, then RecordPurchaseStepCommand
    end
```

## When something fails

- **Refused:** the money goes back. There is no retry, because somebody else probably bought it.
- **No clear answer:** the bot looks for the purchase on CSGOEmpire. Found means bought; not found gives the money back.

**Code:** `src/contexts/trading/bidding/application/withdraw-item/`

**Next:** [receiving-a-purchase](receiving-a-purchase.md)
