# Resuming the auctions we were in

After a restart, or after a missed bid, the bot goes back to the auctions it had joined.

| Starts when                                         | Repeats                                           | Stops when                   |
| --------------------------------------------------- | ------------------------------------------------- | ---------------------------- |
| The bot starts, or `OutbidMissedEvent` is published | At startup: every 5 s after a failure, 5 attempts | It works, or attempt 5 fails |

```mermaid
sequenceDiagram
    autonumber
    participant S as Startup or account sync
    participant B as Bidding
    participant E as CSGOEmpire
    participant A as Activity
    S->>B: ResumeParticipationsCommand
    B->>B: read the saved participations
    alt none is saved
        B->>B: stop
    else some are saved
        B->>E: read the active auctions
        B->>B: end the ones that are over (expired), with ParticipationEndedEvent
        loop each auction that is still active
            B-)A: AuctionChangedEvent, then FollowAuctionCommand
            opt a rival leads it
                B->>B: OutbidEvent
                B->>B: PlaceBidCommand or EndParticipationsCommand
            end
        end
    end
```

## When something fails

- At startup, each failure is logged and tried again after 5 s. After attempt 5 the bot stops trying until the next `OutbidMissedEvent` or restart.
- A saved auction that isn't active and isn't over yet stays saved: the [sweep](participations-sweep.md) removes it later.

**Code:** `src/contexts/trading/bidding/infrastructure/controllers/participations.startup.ts`, `application/resume-participations/`
