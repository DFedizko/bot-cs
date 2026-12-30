# Bot startup and stop

What the bot turns on, in order, and what is lost when it stops.

| Starts when              | Repeats        | Stops when                             |
| ------------------------ | -------------- | -------------------------------------- |
| `bun src/main.ts` is run | Once per start | The process gets `SIGINT` or `SIGTERM` |

```mermaid
sequenceDiagram
    autonumber
    participant M as main.ts
    participant B as Bootstrap
    participant S as Storage
    participant C as Command bus
    participant E as CSGOEmpire
    M->>B: run()
    B->>S: prepare the database, then load wanted items, pause and participations
    B->>B: subscribe every listener to its event bus
    B->>B: start the HTTP server
    B-)B: start loading the catalog, without waiting
    B->>C: AnnouncePauseCommand
    B->>E: open the WebSocket and the session
    B->>C: SynchronizeAccountCommand
    B->>B: listen to new_item, auction_update and deleted_item
    B->>C: start the sweep timer, then ResumeParticipationsCommand
    B->>B: start the account sync timer
    B->>E: read the active purchases and resume their deliveries
    B-)C: ResumeSalesCommand, without waiting
    B-)C: RenewTradeTrackingCommand, without waiting
    B->>E: read the active deposits (deposit reconciler)
    B-)B: start the trade records reconciler, without waiting
    B->>B: start the evaluation summary timer
    B->>B: mark the health check as ready
    M->>B: SIGINT or SIGTERM calls stop(signal)
    B->>B: log and flush the logs, then the process exits
```

## Good to know

- Stopping cancels nothing: timers and followed offers live in memory and end with the process. The next start rebuilds them from the database, CSGOEmpire and Steam.
- Items published while the bot is off are never evaluated.
- An error that a step doesn't handle itself stops the startup, so the health check never becomes ready.

**Code:** `src/main.ts`, `src/composition-root/bootstrap.ts`

**Related:** [participations-resume](participations-resume.md), [sales-resume](sales-resume.md), [trade-records-reconciler](trade-records-reconciler.md)
