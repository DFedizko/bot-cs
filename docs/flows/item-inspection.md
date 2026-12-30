# Inspecting a received item

Reads the item's pattern number, exact float and paint index from our own Steam inventory.

| Starts when                                                               | Repeats                | Stops when                                             |
| ------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------ |
| `ItemReceivedEvent`, or `TradeLockEndedEvent` if nothing was found before | At most twice per item | The item was read, or it can't be found with certainty |

```mermaid
sequenceDiagram
    autonumber
    participant O as Delivery or Trade records
    participant D as Delivery
    participant S as Steam
    participant T as Trade records
    O-)D: ItemReceivedEvent
    D->>D: InspectItemCommand
    D->>S: which item did that trade offer give us?
    D->>S: read that item in our inventory
    alt found
        D-)T: ItemInspectedEvent
        T->>T: RecordInspectionCommand
        T->>T: save TradeRecordItemInspectedEvent
    else not found
        D->>D: log it and stop
        Note over O,D: When its trade lock ends
        O-)D: TradeLockEndedEvent
        D->>D: InspectItemCommand, for the last time
    end
```

## When something fails

- An error is only logged. It never affects receiving, listing or selling.
- Without the Steam offer's id, as in a purchase found only in CSGOEmpire's history, the item isn't inspected.
- An unknown value stays empty: the bot never guesses.

**Code:** `src/contexts/delivery/application/inspect-item/`, `src/contexts/trade-records/application/record-inspection/`
