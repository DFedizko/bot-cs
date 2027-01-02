# Live activity stream

The auctions page sees what the bot does, as it happens.

| Starts when                                        | Repeats                                                     | Stops when                     |
| -------------------------------------------------- | ----------------------------------------------------------- | ------------------------------ |
| The page opens `GET /accounts/:accountId/activity` | A message per news, and a heartbeat every 10 s without news | The page closes the connection |

```mermaid
sequenceDiagram
    autonumber
    participant U as Auctions page
    participant A as Activity
    participant T as Trade records
    participant C as Catalog
    participant O as Other contexts
    U->>A: open the stream
    A->>A: RecallTradesCommand
    A->>T: read the latest trades
    A->>A: WatchActivityQuery
    A->>C: wait for its first load, 5 s at most
    A->>C: look the items up by name
    A-->>U: the present state, or what was missed since the last message
    loop while the page is open
        O-)A: integration event
        A->>A: its command (table below)
        A->>C: look the item up by name
        A-->>U: the news
        A-->>U: heartbeat, when nothing happens for 10 s
    end
    U->>A: close
```

| Event                                                                                                                                                                                   | Command                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `ItemsSeenEvent`                                                                                                                                                                        | `NoteCheckedItemsCommand`   |
| `ItemJudgedEvent`                                                                                                                                                                       | `RecordDecisionCommand`     |
| `BidAnsweredEvent`                                                                                                                                                                      | `RecordBidAnswerCommand`    |
| `AuctionChangedEvent`                                                                                                                                                                   | `FollowAuctionCommand`      |
| `AuctionEndedEvent`                                                                                                                                                                     | `EndAuctionCommand`         |
| `PurchaseAttemptedEvent`, `PurchaseConfirmedEvent`, `DeliveryProgressedEvent`, `ItemReceivedEvent`, `PurchaseEndedEvent`                                                                | `RecordPurchaseStepCommand` |
| `ItemDepositedEvent`, `ItemSoldEvent`, `SaleOfferSentEvent`, `SaleOfferAcceptedEvent`, `SaleOfferCancelledEvent`, `DepositReversibleEvent`, `DepositCreditedEvent`, `DepositEndedEvent` | `RecordSaleStepCommand`     |
| `BiddingPauseChangedEvent`                                                                                                                                                              | `ChangePauseCommand`        |
| `MarketConnectionChangedEvent`                                                                                                                                                          | `ChangeConnectionCommand`   |

## Good to know

- The commands run even when no page is open, so the page starts with the present state.
- Everything lives in memory. After a restart only the trades come back, from the trade records.
- If the trade records can't be read, the stream still opens, with a warning in the log.
- An item's float, fade, blue and stickers come back with its trade. The catalog fills the picture, type, rarity and wear, and the pictures of the stickers, only where nothing better is known.
- If the catalog fails or doesn't know the item, the stream tells what is known without it.

**Code:** `src/contexts/activity/`, `src/packages/external/http/server/sse-page.ts`
