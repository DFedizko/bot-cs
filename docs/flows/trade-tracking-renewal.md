# Trade tracking renewal (timer)

CSGOEmpire follows our Steam trades with a token that expires, and pays no sale without it. This timer renews it.

| Starts when    | Repeats                                                        | Stops when    |
| -------------- | -------------------------------------------------------------- | ------------- |
| The bot starts | 2 h before the token expires, with a check at least every 24 h | The bot stops |

```mermaid
sequenceDiagram
    autonumber
    participant T as Startup or renewal timer
    participant D as Delivery
    participant E as CSGOEmpire
    participant S as Steam
    T->>D: RenewTradeTrackingCommand
    D->>E: read the token's status
    alt it lasts more than 2 h
        D->>T: plan the next run for 2 h before its end
    else it is missing or ends soon
        D->>S: read a new token
        D->>E: send the new token
        D->>E: read the status again
        D->>T: plan the next run for 2 h before the new end
    end
    opt something failed
        D->>T: try again in 1 min, then 2, 4, up to 30 min
    end
```

## When something fails

- It never stops trying. From failure 3 on, each one is an alert, because unpaid sales are at risk.
- If the Steam account isn't the one CSGOEmpire follows, the alert comes at once.
- No event is published.

**Code:** `src/contexts/delivery/application/renew-trade-tracking/`, `infrastructure/trade-tracking/trade-tracking-renewals.timer-adapter.ts`
