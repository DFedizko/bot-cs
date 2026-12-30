# Deposit reconciler (reconciler)

Reads every active deposit from CSGOEmpire and takes the next step of each one, so a lost message never loses a sale.

| Starts when                                                               | Repeats                              | Stops when                             |
| ------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------- |
| The bot starts, `ItemsDepositedEvent`, or any `trade_status` of a deposit | Every 60 s while a deposit is active | No deposit is active, or the bot stops |

```mermaid
flowchart TD
    Start([Startup, ItemsDepositedEvent or trade_status]) --> Busy{Already running?}
    Busy -- yes --> Rerun[Ask for one more pass after this one]
    Busy -- no --> Read[Read the active deposits from CSGOEmpire]
    Rerun -.-> Read
    Read -- failed --> Wait[Wait 60 s]
    Read -- each deposit --> Sold{Sold and waiting for our offer?}
    Sold -- no --> Status[Same handling as its status update]
    Sold -- yes, no offer sent yet --> Publish[PublishItemSoldCommand]
    Publish --> Event([ItemSoldEvent])
    Sold -- yes, offer already sent --> Mark[MarkSaleSentCommand]
    Status --> Active{Any deposit still active?}
    Event --> Active
    Mark --> Active
    Active -- yes --> Wait
    Wait --> Read
    Active -- no --> Stop([Stops until something starts it again])
```

## Good to know

- Each account has one timer and one pass at a time, so a sale isn't handled twice.
- `ItemSoldEvent` is published again after 2 min while no offer was sent. This is how a sale recovers when Steam or CSGOEmpire is down.
- A sale without its buyer, trade link or deadline, or with a link that isn't the buyer's, is never announced: the owner gets an alert.

**Code:** `src/contexts/trading/deposit/application/reconcile-deposits/`, `publish-item-sold/`

**Next:** [selling-an-item](selling-an-item.md)
