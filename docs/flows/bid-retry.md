# Bid retry (timer)

Tries again a bid that CSGOEmpire refused only for now.

| Starts when                                                      | Repeats                                                    | Stops when                                                                            |
| ---------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| A bid is refused by the rate limit or because the item is locked | After 61 s (rate limit) or 3 s (locked), 3 attempts in all | The bid is placed, the auction ends, the price passes our maximum, or attempt 3 fails |

```mermaid
sequenceDiagram
    autonumber
    participant B as Place bid handler
    participant R as Bid retries timer
    participant E as CSGOEmpire
    B->>E: place the bid
    E-->>B: rate limited, or item locked
    B->>B: give the reserved money back and keep the participation
    B->>R: schedule the next attempt
    Note over R: 61 s for a rate limit, 3 s for a lock
    R->>B: PlaceBidCommand (next attempt)
    alt we already hold it, or the auction is over
        B->>B: stop
    else still open
        B->>E: read the active auctions
        alt the bid is already ours
            B->>B: reserve the money, then BidPlacedEvent
        else the next bid fits our maximum
            B->>E: place the bid
        else above our maximum
            B->>B: EndParticipationsCommand (left)
        end
    end
```

## Good to know

- After a rate limit the waiting bids go out in groups of 10, with 10 s between groups, so they don't cause a new block.
- One auction has at most one waiting retry.
- The waiting retries live in memory: a restart loses them, and [participations-resume](participations-resume.md) picks up the saved auctions.

**Code:** `src/contexts/trading/bidding/infrastructure/scheduling/bid-retries.timer-adapter.ts`, `application/place-bid/`
