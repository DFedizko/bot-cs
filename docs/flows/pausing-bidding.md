# Pausing and resuming bidding

The owner stops the bot from buying new items, without stopping the rest.

| Starts when                                                          | Repeats          | Stops when                 |
| -------------------------------------------------------------------- | ---------------- | -------------------------- |
| `PATCH /accounts/:accountId/bidding`, or the bot starts while paused | Once per request | The new state is announced |

```mermaid
sequenceDiagram
    autonumber
    participant U as Frontend
    participant B as Bidding
    participant A as Activity
    U->>B: PATCH /accounts/:accountId/bidding
    B->>B: ToggleBiddingCommand
    alt it is already in that state
        B->>B: stop
    else it changes
        B->>B: save the pause in the database
        B-)A: BiddingPauseChangedEvent
        A->>A: ChangePauseCommand
    end
    U->>B: GET /accounts/:accountId/bidding
    B-->>U: ReadBiddingPauseQuery
    Note over B,A: At startup, only when paused
    B->>B: AnnouncePauseCommand
    B-)A: BiddingPauseChangedEvent
```

## What a pause stops

| Still runs                                                          | Stops                |
| ------------------------------------------------------------------- | -------------------- |
| Answering rivals in joined auctions, deliveries, sales, reconcilers | Evaluating new items |

**Code:** `src/contexts/trading/bidding/application/toggle-bidding/`, `announce-pause/`, `read-bidding-pause/`
