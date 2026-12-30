# Auction journal (timer)

Follows each approved auction to tell the live page what happens and to log one summary at its end.

| Starts when                                           | Repeats                         | Stops when                                                                     |
| ----------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------ |
| An auction item is approved, or an auction is resumed | On every bid and auction update | 10 s after the auction's end, when we leave it, or after 5 min without joining |

```mermaid
sequenceDiagram
    autonumber
    participant B as Bidding handlers
    participant J as Auction journal
    participant A as Activity
    B->>J: approved or resumed
    loop until the auction ends
        B->>J: our bid was answered
        J-)A: BidAnsweredEvent, then RecordBidAnswerCommand
        B->>J: the auction changed
        J-)A: AuctionChangedEvent, then FollowAuctionCommand
        J->>J: move the timer to 10 s after the new end
    end
    alt we left it
        B->>J: left
    else the timer ran after the end
        J->>J: won if we lead, else lost
    else 5 min passed and we never joined
        J->>J: not joined
    end
    J-)A: AuctionEndedEvent, then EndAuctionCommand
    J->>J: log the auction's summary
```

## Good to know

- It only tells: it never bids and never decides anything.
- "Won" here means that we led when the time ended. The purchase is certain only with `PurchaseConfirmedEvent`.
- The news waits until the bot is free, at most 1,000 at a time; what doesn't fit is dropped with a warning.

**Code:** `src/contexts/trading/bidding/infrastructure/observability/auction-journal.logging-adapter.ts`, `infrastructure/announcements/`
