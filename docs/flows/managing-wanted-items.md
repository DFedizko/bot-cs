# Managing wanted items

The owner tells the bot what to buy and until which price.

| Starts when                          | Repeats          | Stops when             |
| ------------------------------------ | ---------------- | ---------------------- |
| The frontend calls one of the routes | Once per request | The answer is returned |

```mermaid
sequenceDiagram
    autonumber
    participant U as Frontend
    participant B as Bidding
    participant S as Database and memory cache
    U->>B: add, edit, remove, or turn on and off
    B->>B: AddWantedItemCommand, EditWantedItemCommand, RemoveWantedItemCommand or ToggleWantedItemCommand
    B->>S: save it
    B-->>U: done
    U->>B: list
    B->>B: ListWantedItemsQuery or ListAccountsQuery
    B-->>U: the wanted items or the accounts
    Note over B,S: The next EvaluateItemCommand already uses the change
```

## Good to know

- No event is published: the evaluation reads the wanted items from memory on each new item.
- A change doesn't touch auctions the bot already joined. They keep the maximum from when they were approved.

**Code:** `src/contexts/trading/bidding/application/*-wanted-item/`, `list-wanted-items/`, `list-accounts/`
