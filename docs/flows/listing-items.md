# Listing items for sale

The owner puts items on sale, changes a price, cancels a listing or sells at once.

| Starts when                                  | Repeats          | Stops when                                                           |
| -------------------------------------------- | ---------------- | -------------------------------------------------------------------- |
| The frontend calls one of the deposit routes | Once per request | CSGOEmpire answers; a new listing is then followed by the reconciler |

```mermaid
sequenceDiagram
    autonumber
    participant U as Frontend
    participant P as Deposit
    participant E as CSGOEmpire
    participant O as Other contexts
    U->>P: GET inventory (ListInventoryQuery)
    U->>P: POST deposits
    P->>P: DepositItemsCommand
    P->>E: list the items
    P-)P: ItemsDepositedEvent
    P->>P: wake up the deposit reconciler
    E->>P: trade_status "Processing"
    P->>P: TrackDepositUpdateCommand
    P-)O: ItemDepositedEvent
    Note over O: RecordListingCommand, RecordSaleStepCommand
    opt the owner changes a listing
        U->>P: UpdateDepositPriceCommand, CancelDepositCommand or SellDepositNowCommand
        P->>E: do it
    end
    U->>P: GET deposits (ListDepositsQuery)
```

## Good to know

- An item listed straight on CSGOEmpire's site enters the flow at its `trade_status` message.
- Changing, cancelling or selling now publishes nothing: the result comes back as a new `trade_status`.
- `deposit_failed` from CSGOEmpire runs `AlertDepositFailureCommand`, which only alerts.

**Code:** `src/contexts/trading/deposit/application/`

**Next:** [deposit-status-updates](deposit-status-updates.md), [deposit-reconciler](deposit-reconciler.md)
