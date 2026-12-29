# trading/bidding

The **bidding** bounded context decides **what to buy and how much to pay**. It watches the items listed on the marketplace, checks each one against the wanted items of an account, and bids in auctions within the max price the user set. **Bidding is the core bounded context: the reason the bot exists.** In Strategic DDD terms it implements the core subdomain; everything else (delivery, the marketplace session, the HTTP API, the frontend) supports it. Its edge over other buyers is speed, so changes here weigh latency first.

## Responsibilities

- Manage the **wanted items** of each account: add, edit (max price), remove, enable and disable.
- **Evaluate** every new marketplace item against the account's wanted item of the same name and decide whether to buy it, and up to which price.
- **Bid** on approved items that are in auction, and keep one **auction participation** per auction with its max bid.
- **Counter-bid** when another buyer outbids the account, and **leave the auction** when the next bid would exceed the max bid.
- Keep each account's **balance and reservations** in sync with the marketplace (active auctions and active trades), so a bid never spends more than the account can pay.
- Announce approved items that are **off auction** (sold at a fixed price) with their own event. Withdrawing them isn't implemented: `WithdrawItemCommand` and a listener that dispatches it exist, but the command has no handler.

Out of scope: receiving the bought item through Steam and closing the purchase on the marketplace (`delivery`), the CS2 vocabulary shared with other contexts (`shared-kernel`), the CSGOEmpire WebSocket session and shared trading concepts (`trading/shared`), and selling or depositing items.

## Ubiquitous language

| Term                                   | Meaning                                                                                                                                                                          |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account                                | The aggregate for one marketplace account: its id (the CSGOEmpire user id), name, balance and reservations.                                                                      |
| Wanted item                            | The aggregate for one item an account wants to buy, identified by its market name within the account. Holds `maxFor` and whether it's enabled.                                   |
| `maxFor`                               | The highest price the account will pay, as a percentage over the item's recommended price (`-3` pays at most 3% below it).                                                       |
| Recommended price / reference price    | The marketplace's suggested price for the item (`suggested_price`), the base `maxFor` and the max price are computed from.                                                       |
| Above recommended percentage           | How far the listed price is over the recommended price, as the marketplace reports it. Compared with `maxFor` to approve or reject.                                              |
| Bid candidate                          | The listed item as the wanted item sees it: its value, reference price and above recommended percentage.                                                                         |
| Bid decision                           | The result of evaluating a candidate: `approved`, `skipped` (the wanted item is disabled), the `maxPrice` and the `failures` (one description per unmet rule).                   |
| Approved in auction / off auction      | An approved item that is sold by auction (it has an end time) or at a fixed price. Each leads to its own event and next step.                                                    |
| Auction participation                  | The aggregate for one auction the bot has bid on: auction id, account and max bid. Created on the first bid, removed when the bot leaves the auction.                            |
| Max bid / max price                    | The highest value the bot may bid in an auction, computed from the reference price and `maxFor` when the item is approved.                                                       |
| Bid incrementer                        | The rule for the next bid after being outbid: one cent more below 50 cents, otherwise 1% more.                                                                                   |
| Outbid                                 | Another buyer, none of our accounts, became the highest bidder of an auction an account had a reservation for.                                                                   |
| Balance (total / reserved / available) | Total is the account's coins, reserved is held for open bids and trades, available is what's left to bid with. A bid needs the available balance to cover it.                    |
| Reservation                            | Coins held for one auction or trade, keyed by its id. Reserved when bidding and, at startup, for active auctions and trades; refunded when outbid or when placing the bid fails. |
| Coin cent                              | Every amount in this context is an integer number of cents of the marketplace's coin (`CoinCent` in `trading/shared`).                                                           |
| Pause                                  | An account's bidding is stopped by the user: new items are ignored, and everything already started goes on to its end. Kept over a restart, with the moment it began.            |

## The core flow

From a `new_item` on the WebSocket to a placed bid, a counter bid or leaving the auction. Update the diagram when the flow changes.

```
CSGOEmpire WS "new_item"
  → NewItemWsController ──dispatch──▶ EvaluateItemCommand
      → EvaluateItemCommandHandler (WantedItem.evaluate)
          ├─publish─▶ ItemApprovedInAuctionEvent
          │             → OnItemApprovedInAuctionPlaceBid ──dispatch──▶ PlaceBidCommand
          │                 → PlaceBidCommandHandler (Account.reserveFor, AuctionGateway.placeBid; bids again or leaves on BidAlreadyPlacedError)
          │                     └─publish─▶ BidPlacedEvent
          └─publish─▶ ItemApprovedOffAuctionEvent
                        → OnItemApprovedOffAuctionWithdraw ──dispatch──▶ WithdrawItemCommand

CSGOEmpire WS "auction_update"
  → AuctionUpdateWsController ──dispatch──▶ TrackAuctionUpdateCommand
      → TrackAuctionUpdateCommandHandler
          └─publish─▶ OutbidEvent
                        → OnOutbidCounterBid
                            ├─ next bid ≤ max bid ──dispatch──▶ PlaceBidCommand
                            └─ next bid > max bid ──dispatch──▶ EndParticipationsCommand
```

What the diagram leaves out:

- `EvaluateItemCommandHandler` only logs a rejected item, and a disabled wanted item is skipped. An approved item in auction carries its max price in `ItemApprovedInAuctionEvent`.
- `PlaceBidCommandHandler` checks that the available balance covers the bid, reserves it, places it through the `AuctionGateway`, records the auction participation on the first bid and publishes `BidPlacedEvent`. If placing fails, it refunds the reservation and rethrows, except on `BidAlreadyPlacedError` (someone bid first): it bids again at the next valid bid within the max bid, or leaves the auction (`EndParticipationsCommand`).
- `TrackAuctionUpdateCommandHandler` publishes `OutbidEvent` only when an account holds a reservation for the auction and the new highest bidder is none of our accounts; it refunds that reservation first.
- `OnOutbidCounterBid` computes the next bid with the bid incrementer and leaves the auction (`EndParticipationsCommand` removes the participation) when it exceeds the max bid.
- `SynchronizeAccountCommand` is dispatched at startup: it rebuilds the account from the marketplace's balance and reserves what the account already has in active auctions and active trades.

The chain is defined in `application/`; which steps actually run depends on the listeners bound as `EVENT_LISTENER` in the environment's DI module (which `Bootstrap` subscribes to the event bus) and on the controllers `src/composition-root/bootstrap.ts` resolves. Check both before relying on a step.

## Folders

- `domain/account/`: the `Account` aggregate, its balance, reservations and errors.
- `domain/wanted-item/`: the `WantedItem` aggregate, the bid candidate, prices and percentages, `max-for/` (the max price rules, a percentage over the recommended price or a max value, and their factory) and `errors/`.
- `domain/auction-participation/`: the `AuctionParticipation` aggregate and its max bid.
- `domain/` root: domain rules that belong to no aggregate (`BidIncrementer` and its `Below50Cent` specification).
- `application/<use-case>/`: one folder per intention (add, edit, remove and toggle a wanted item, evaluate item, place bid, track auction update, end auction participation, synchronize account, withdraw item), holding its command, handler, the application events it produces, the listeners that trigger it and the ports it owns (e.g. `active-trades.gateway.ts`).
- `application/`: repository ports shared by several use cases live at its root (`account.repository.ts`, `wanted-item.repository.ts`, `auction-participation.repository.ts`).
- `infrastructure/`: WebSocket and HTTP controllers, gateway adapters (CSGOEmpire and dry run), the wanted item repository over its DAO (`WantedItemRepositoryDaoImpl`), the cached wanted item repository and the in-memory repositories of the other aggregates ([ADR-0001](../../../../adr/0001-keep-in-memory-repositories.md)) in `repositories/`, the wanted item DAO contract and its row type in `daos/`, the row mappers in `persistence/` ([ADR-0009](../../../../adr/0009-sqlite-and-drizzle-for-persistence.md)), the CSGOEmpire HTTP contracts `external/` implements (`http/csgoempire/`) and the route docs.
- `external/`: the CSGOEmpire HTTP adapters, the Drizzle DAOs of wanted items (`daos/`), only the `bidding_wanted_items` table schema in `persistence/`, the zod validation schemas of the HTTP routes and the DI modules (shared, HTTP, development and production).

## Rules

- The core flow is synchronous and in process ([ADR-0002](../../../../adr/0002-synchronous-buses-for-the-core.md)): commands and events of the chain above run one after another in one call path. Never put a broker or an asynchronous bus between its steps, and keep its handlers and listeners fast, with no I/O that isn't needed to decide or place a bid. Slow side effects belong outside the core flow.
- Never bid more than the account can pay: a bid is placed only when the available balance covers it, and only after reserving it. Being outbid and a failed placement each refund the bid's reservation.
- Never bid above the max bid of the auction participation; leave the auction instead.
- A pause only gates new evaluations: `EvaluateItemCommandHandler` checks it before anything else, and nothing after the approval ever does. Counter bids, retries, withdrawals, deliveries and sales never look at it. When the saved pauses can't be read, every account counts as paused.
- Wanted items are stored in the database and served from memory. `WantedItemRepositoryCached` (bound as `WANTED_ITEM_REPOSITORY`) wraps the database-agnostic repository (`WantedItemRepositoryDaoImpl`, over the Drizzle DAO): `Bootstrap` loads every wanted item into it before the WebSocket starts evaluating, every read is answered from memory, and `save` / `removeByName` write to the database first and update memory only after the write succeeds. Evaluating an item never touches the database. The wanted items list query reads the table through its Drizzle DAO.
- Development never places real bids: the development module wraps the auction gateway in the dry-run adapter, which logs each bid instead of sending it. Only the production module binds the real gateway.
- Other contexts use bidding only through its barrel (`index.ts`, contracts only; bidding has none, so create it when another context first needs bidding), and bidding uses other contexts only through theirs, except in its DI modules. The shared kernels (`trading/shared`, `shared-kernel`) are imported directly. See "Communication between bounded contexts" in [`src/ARCHITECTURE.md`](../../../ARCHITECTURE.md).
- Bidding reads the **catalog** only from the wanted items list query (read side), through the catalog's barrel lookup and an adapter in `infrastructure/`; the bidding flow never touches it. Every dependency between contexts is listed in the context map of `src/ARCHITECTURE.md`.
