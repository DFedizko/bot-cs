# Bidding on an auction

From an item that shows up on CSGOEmpire to our first bid.

| Starts when                                        | Repeats           | Stops when                                                        |
| -------------------------------------------------- | ----------------- | ----------------------------------------------------------------- |
| The `new_item` WebSocket message brings an auction | Once per new item | The item isn't approved, the bid is refused, or the bid is placed |

```mermaid
sequenceDiagram
    autonumber
    participant E as CSGOEmpire
    participant B as Bidding
    participant T as Trade records
    participant A as Activity
    E->>B: new_item
    B->>B: EvaluateItemCommand
    alt bidding is paused, or nobody wants the item
        B->>B: count it and stop
    else rejected or skipped
        B-)A: ItemJudgedEvent, then RecordDecisionCommand
        B->>B: log it and stop
    else approved
        B-)A: ItemJudgedEvent, then RecordDecisionCommand
        B->>B: ItemApprovedInAuctionEvent
        B->>B: PlaceBidCommand
        alt the balance doesn't cover the bid
            B->>B: warn and stop
        else the balance covers it
            B->>B: reserve the money and hold the participation
            B->>E: place the bid
            E-->>B: bid placed
            B-)A: BidAnsweredEvent, then RecordBidAnswerCommand
            B->>B: save the participation
            B->>B: BidPlacedEvent
            B-)T: PurchaseAttemptedEvent, then RecordPurchaseAttemptCommand
            B-)A: PurchaseAttemptedEvent, then RecordPurchaseStepCommand
        end
    end
```

## When something fails

- **Refused:** the reserved money goes back.
- **Somebody already bid that value:** the bot bids the next value, up to the maximum. Above it, `EndParticipationsCommand` leaves the auction.
- **Rate limit or locked item:** see [bid-retry](bid-retry.md).
- **No clear answer:** the bot looks for its bid in the active auctions. If it's there, the bid counts as placed; if not, the money goes back. If that check fails too, the money stays reserved until the next [account sync](account-sync.md).

**Code:** `src/contexts/trading/bidding/application/evaluate-item/`, `place-bid/`

**Next:** [answering-a-rival-bid](answering-a-rival-bid.md), then [receiving-a-purchase](receiving-a-purchase.md) if we win
