# Reading and editing trade records

The trades page and the dashboard read the records. The owner can set a cost and write notes.

| Starts when                          | Repeats          | Stops when             |
| ------------------------------------ | ---------------- | ---------------------- |
| The frontend calls one of the routes | Once per request | The answer is returned |

```mermaid
sequenceDiagram
    autonumber
    participant U as Frontend
    participant T as Trade records
    participant S as Database
    participant C as Catalog
    U->>T: read a list, a record or the dashboard
    T->>T: ListTradeRecordsQuery, GetTradeRecordQuery, SummarizeTradesQuery, ShowProfitOverTimeQuery or ForecastCapitalQuery
    T->>S: read the projection
    T->>C: for a list or a record, ask the names of its rare patterns
    T-->>U: the answer
    U->>T: set the cost or write notes
    T->>T: SetCostCommand or WriteNotesCommand
    T->>S: save TradeRecordCostSetEvent or TradeRecordNotesWrittenEvent, and the projection
    T-->>U: done
```

## Good to know

- If a reconciler changes the same record at the same moment, the command is tried again on the new version.

**Code:** `src/contexts/trade-records/application/`, `infrastructure/controllers/`
