# activity

The **activity** bounded context is a supporting subdomain: it tells the web app, live, **what the bot sees and does**. It only reads: it decides nothing about trading, saves nothing and never changes another context ([ADR-0017](../../../adr/0017-live-activity-as-a-read-only-context.md)).

## Responsibilities

- Turn the integration events of `bidding`, `deposit`, `delivery` and `trading/shared` into entries of one live log.
- Keep, in memory, the skins in progress, the finished ones, the day's totals and what the quiet screen shows.
- Give each page the present state and then every new entry, with no gap and no repeat.

Out of scope: prices, bids and any other decision (`trading`), the lasting story of a trade (`trade-records`), and sentences: it tells facts, and the page writes the words.

## Ubiquitous language

| Term             | Meaning                                                                                                                          |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Entry            | One fact shown to the page, with its kind, time, account and, when it is about one, its item.                                    |
| Fact key         | What identifies a fact, so it shows once. A trade's end has the same key live and in `trade-records`; its earlier steps may not. |
| Seen             | New items that weren't on the wanted list, grouped at most once a second.                                                        |
| Decided          | An item of the wanted list the bot approved, rejected or skipped.                                                                |
| Skin in progress | An item the bot is bidding on, receiving or selling: one card of the page.                                                       |
| Bid ladder       | The latest bids of an auction, ours or of another bidder, ordered by price.                                                      |
| Finished         | An item that left the page's cards, with its result.                                                                             |
| Position         | An entry's place in the log. The id a browser sends back joins it to the process that wrote it.                                  |
| Present state    | The first message of a new page: everything above as it stands now.                                                              |

## Flow

Integration event → listener → command → the account's read model, then the live log. The route dispatches `recall-trades` and then asks `watch-activity`, which answers the present state and follows the log.

## Folders

- `application/<use-case>/`: a command, its handler and one listener per event that leads to it.
- `application/account-activity/`: the read model of one account, as classes.
- `application/recall-trades/`: the command that brings in the history, and the trade history port.
- `application/watch-activity/`: the query, its handler, its response and the port it reads from.
- `infrastructure/log/`: the read models, the live log and the cursor each page follows it with.
- `infrastructure/`: also the controller, the stream's messages and the adapter that reads the history.

## Rules

- No `domain/`, aggregate, repository, table or file.
- A command changes only what the page shows; the query changes nothing.
- A live command's handler never waits, so entries keep the order of the events.
- Learn facts only from integration events. When a fact has none, its owner publishes one.
- A listener does no I/O and never throws.
- Everything kept in memory has a fixed limit.
- Events may repeat or arrive late: applying one again, or after a newer one, must not take a skin back.
- An unknown value is null, never zero.
- An entry never says who the other bidder, the seller or the buyer is.
