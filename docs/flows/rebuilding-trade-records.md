# Rebuilding the trade records projection

The facts are the truth; the table that the pages read can be built again from them.

| Starts when                                   | Repeats | Stops when                     |
| --------------------------------------------- | ------- | ------------------------------ |
| Somebody runs `bun run trade-records:rebuild` | Never   | Every record was written again |

```mermaid
sequenceDiagram
    autonumber
    participant U as Owner
    participant R as Rebuild script
    participant T as Trade records
    participant S as Database
    U->>R: bun run trade-records:rebuild
    R->>S: prepare the database
    R->>T: RebuildProjectionCommand
    T->>S: read every fact
    T->>S: write the projection again
    R-->>U: how many records there are
```

It publishes no event, and never contacts CSGOEmpire or Steam.

**Code:** `src/rebuild-trade-records.ts`, `src/composition-root/trade-records-rebuild.ts`, `src/contexts/trade-records/application/rebuild-projection/`
