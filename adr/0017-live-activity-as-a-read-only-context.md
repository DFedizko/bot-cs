# ADR-0017: Live activity as a read-only context

- **Date:** 2026-12-29
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

The web app needs a page that shows, live, what the bot sees and does: the items it judges, each auction it is in, the purchases it receives and the items it sells. Those facts happen in `bidding`, `deposit` and `delivery`, and none of them may wait for a page: bidding is a race of milliseconds ([ADR-0002](0002-synchronous-buses-for-the-core.md)).

The page only shows. It changes nothing, decides nothing and has nothing to save: what must last is already in `trade-records` ([ADR-0010](0010-event-sourcing-in-trade-records.md)).

## Decision

We will add a supporting bounded context, `activity`, that only reads:

- **Transaction scripts, with no domain layer and no storage**, like the catalog ([ADR-0005](0005-catalog-without-a-domain-model.md)). Each use case that takes in facts is a command that changes only what the page shows, in memory. One query, `watch-activity`, reads it and changes nothing.
- **It learns only from integration events.** When a fact was known only inside its context, the owner now publishes an event for it. Bidding publishes after the bid was sent, from a bounded queue that runs when the bot is free.
- **One listener per event dispatches the command of its use case**, as in the other contexts. The command is handled before the next event, so the order of the events is the order of the page.
- **An in-memory log with positions, and a projection of it.** Each event becomes an entry of a log of fixed size. Each command handler updates the account's read model (the skins in progress, the finished ones and the totals) and then adds the entry. A page gets the present state and then every entry after its position; a page that comes back continues from its last position. The id names the process too, because positions start again with it.
- **The history comes from `trade-records`**, through a port `activity` owns and the barrel of `trade-records`. The route dispatches `recall-trades` to bring it in before it asks the query. A step with the same key on both sides shows once, and history never reopens a trade whose end was seen live.
- **A real-time contract in `packages/`** (`EventStream`): messages with an id, a name and data. Server-sent events implement it in `packages/external`, which owns the text format, the heartbeat, the limit of open pages and what happens to a slow page.

Alternatives we rejected:

- **Inside `bidding`:** the page also shows receiving and selling, and the core would carry a concern of the screen.
- **An own table or event store:** a second copy of what `trade-records` keeps, and writes for facts nobody needs tomorrow.
- **Relaying the marketplace's messages:** they carry data of other people, change with the provider and don't say what the bot decided.
- **WebSocket:** the page sends nothing, and the browser already reconnects server-sent events with the last id.
- **A message broker now:** there is one process, and the bus we have is enough.

## Consequences

- A restart loses the bids, the lost and left auctions and the count of checked items; the page says since when they are counted. Trades come back from `trade-records`.
- It works with one bot process: the log and the open pages live in its memory.
- A slow page is cut off and starts again with the present state; it never makes the bot wait.
- An event that can't be published or shown is logged and lost for the page, and the trade goes on.
- To make it a service, the events would travel through a broker and the history port would call an API. The read model, the commands, the query and the contract with the page stay.
