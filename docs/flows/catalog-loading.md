# Loading the catalog

Downloads the list of CS2 items once and keeps it in memory for the searches.

| Starts when                                                | Repeats                    | Stops when            |
| ---------------------------------------------------------- | -------------------------- | --------------------- |
| The bot starts, or somebody searches while it isn't loaded | Only while it isn't loaded | The catalog is loaded |

```mermaid
sequenceDiagram
    autonumber
    participant S as Startup
    participant C as Catalog
    participant G as Public item list
    participant U as Frontend
    S-)C: warm up
    C->>G: download the items
    alt loaded
        C->>C: index names, searches and wears in memory
    else failed
        C->>C: log the error and wait for the next search
    end
    U->>C: SearchCatalogItemsQuery or ListCatalogItemWearsQuery
    alt the catalog is loaded
        C-->>U: the items
    else not yet
        C-)C: start loading again, unless it already is
        C-->>U: catalog unavailable
    end
```

## Good to know

- The bot doesn't wait for it: bidding works without the catalog.
- It publishes no event, and new items appear only after a restart.

**Code:** `src/contexts/catalog/infrastructure/`
