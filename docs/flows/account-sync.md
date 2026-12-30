# Account sync (job)

Compares the balance and the reserved money in memory with CSGOEmpire, and fixes what is different.

| Starts when                                                                        | Repeats     | Stops when    |
| ---------------------------------------------------------------------------------- | ----------- | ------------- |
| The bot starts, the connection returns, or a sale is paid (`DepositCreditedEvent`) | Every 5 min | The bot stops |

```mermaid
sequenceDiagram
    autonumber
    participant S as Startup, timer, reconnection or DepositCreditedEvent
    participant B as Bidding
    participant E as CSGOEmpire
    Note over S,B: Only the first time, at startup: SynchronizeAccountCommand
    S->>B: ResynchronizeAccountCommand
    loop up to 3 attempts, until nothing changed meanwhile
        B->>E: read the balance, the active auctions and the active trades
        B->>B: compare with the account in memory
        opt we lost a live bid without knowing, and it is attempt 3
            B->>B: OutbidMissedEvent
            B->>B: ResumeParticipationsCommand
        end
    end
    alt nothing changed while reading
        B->>B: save the account and log the difference
    else it kept changing
        B->>B: postpone to the next sync
    end
```

## Good to know

- After a reconnection it runs at once, then rests 30 s, so a connection that keeps dropping doesn't flood CSGOEmpire.
- It never saves a reading taken while a bid was being placed: it reads again.
- A failed sync is only logged, because the next one comes in 5 minutes.

**Code:** `src/contexts/trading/bidding/infrastructure/controllers/account-sync.startup.ts`, `application/synchronize-account/`
