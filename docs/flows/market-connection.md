# Connection with CSGOEmpire

Tells the rest of the bot when the WebSocket drops and returns.

| Starts when                                          | Repeats         | Stops when    |
| ---------------------------------------------------- | --------------- | ------------- |
| The WebSocket connects, drops, or tries to reconnect | On every change | The bot stops |

```mermaid
sequenceDiagram
    autonumber
    participant E as CSGOEmpire
    participant W as Market connection
    participant A as Activity
    participant S as Account sync
    participant R as Trade records reconciler
    E->>W: init, authenticated
    W-)A: MarketConnectionChangedEvent (connected)
    A->>A: ChangeConnectionCommand
    E--xW: disconnect
    W-)A: MarketConnectionChangedEvent (disconnected)
    E->>S: disconnect: remember that messages were missed
    loop until it returns
        W->>E: reconnect
        W-)A: MarketConnectionChangedEvent (attempt number)
    end
    E->>W: init, authenticated
    W-)A: MarketConnectionChangedEvent (connected)
    E->>S: init: ResynchronizeAccountCommand
    W-)R: MarketConnectionChangedEvent (connected again)
    Note over R: runs 30 s later
```

## Good to know

- CSGOEmpire doesn't repeat the messages lost while disconnected. The jobs recover them: [account-sync](account-sync.md), [deposit-reconciler](deposit-reconciler.md), [sale-offer-follow-up](sale-offer-follow-up.md) and [trade-records-reconciler](trade-records-reconciler.md).

**Code:** `src/contexts/trading/shared/infrastructure/controllers/market-connection.ws-controller.ts`
