# delivery

The **delivery** bounded context owns the Steam side of every trade: **receiving the items we bought** (accepting the seller's trade offer and closing the purchase on the marketplace) and **sending the items we sold** (sending the buyer the trade offer, confirming it and following it until the buyer accepts it or the trade ends). It doesn't decide what to buy, what to sell or at which price; that is `trading` ([ADR-0006](../../../adr/0006-selling-on-csgoempire.md) for selling).

## Responsibilities

- Track one **delivery** per bought item and account, from the purchase until the item is received or the trade ends (disputed, failed, cancelled).
- Verify the Steam trade offers the account received and accept **only** the one that delivers exactly the bought item.
- Cancel received offers that ask for any of our items.
- Confirm accepted offers with the account's mobile authenticator when Steam asks for it.
- Tell the marketplace the item was received, or dispute the trade when the right offer never arrives.
- Keep one Steam session per account, logged in with that account's credentials.
- For a sold item (`ItemSold`): send the buyer one trade offer carrying exactly that item, confirm it with the mobile authenticator, and announce it (`SaleOfferSent`).
- Follow each sale offer: accepted → `SaleOfferAccepted`; declined by the buyer → re-send safely; cancelled by someone we don't know → security alert and stop; the marketplace cancelled or timed out the trade, or completed it and the deadline passed without the buyer accepting → cancel the Steam offer and announce it (`SaleOfferCancelled`).
- Renew the marketplace's trade-tracking token every day (CSGOEmpire pays sellers only while it can track their trades).
- **Inspect** each received item in our own Steam inventory and announce its pattern number, exact float and paint index (`ItemInspected`).

Out of scope: evaluating items, bidding, balances and reservations (`trading/bidding`), and listing, pricing, cancelling or marking deposits as sent (`trading/deposit`).

## Ubiquitous language

| Term                      | Meaning                                                                                                                                                                                                                                   |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Delivery                  | The aggregate: one bought item on its way to one account. Identified by the marketplace's trade id.                                                                                                                                       |
| Trade id / trade offer id | The marketplace's ids for the purchase (`id`) and for its trade offer (`tradeoffer_id`). Each endpoint documents which one it takes.                                                                                                      |
| Expected item             | The asset (asset id, app id, market name) the seller must send. For a commodity, whose copies are all identical, another copy from the known seller counts too.                                                                           |
| Received offer            | A Steam trade offer sent to our account, as the domain sees it.                                                                                                                                                                           |
| Offer verification        | The policy (specifications with a rejection reason each) that decides whether a received offer is the right one.                                                                                                                          |
| Delivery step             | One command of the delivery flow (accept, confirm, mark received, cancel an offer), triggered by the event of the previous step.                                                                                                          |
| Sale offer                | The trade offer we send a buyer for one sold item, identified by the marketplace's deposit id and Steam's trade offer id.                                                                                                                 |
| Verified partner          | The buyer's Steam id as the marketplace gives it (`metadata.partner.steam_id`), matched by the trade URL and by the Steam offer.                                                                                                          |
| Trade tracking token      | The Steam access token the marketplace uses to track our trades; valid 24 hours, renewed by us. Read from the access token of the bot's own Steam web session: the page CSGOEmpire's docs name was retired by Steam (checked 2026-12-07). |

## Safety rules (non-negotiable)

These apply to every change that touches trades:

- Never accept a **received** offer in which we give any item; cancel it. Send offers only for a sold item, following the sending rules below.
- Accept only an offer that carries exactly the expected item (nothing more, nothing less), from the expected seller when the marketplace provides it, with no trade hold, active and not glitched. When in doubt, accept nothing.
- The expected item is the exact asset, always for skins: float, pattern and stickers change their value. Another asset counts as the expected item only when Steam marks it as a commodity (all copies are identical, and sellers do send another one), its app id and market hash name are the expected ones, and the marketplace told us the seller the offer comes from. A missing flag means not a commodity; never decide it from the item's name or type.
- Accept only when exactly one received offer passes verification. The exact asset wins: look at identical copies only when no passing offer carries it, never take a copy that is the exact asset of another open purchase, and never take one offer for two purchases. Several identical copies are fine only when they are no more than the account's open purchases of that same item from that same known seller, because any copy settles any of them: then take the lowest offer id. With more copies than purchases, accept nothing.
- Respect Steam's rate limits: no busy loops, back off on HTTP 429, never retry a refused login right away, cancel offers one after another.
- Never log or persist secrets (passwords, shared and identity secrets, session cookies, API keys). Log decisions (accepted, rejected with its reason, cancelled, disputed) through the `Logger` port.
- Development mode never acts on a trade: it reads real offers but only logs accepts, sends, cancels, confirmations, marks, disputes and token updates.

### Sending a sold item

- Send only to the `trade_url` the marketplace gives for that deposit, and only after checking that the trade URL's partner and the Steam offer's partner both equal the marketplace's `metadata.partner.steam_id`.
- One offer per sold item, carrying **exactly** that asset (asset id, app id 730, context 2) from our side and **nothing** from theirs.
- Before confirming with the mobile authenticator, re-read the offer from Steam: same offer id, same partner, exactly our one asset, nothing received, state active. Confirm only that offer id; never confirm anything else.
- Never act after the marketplace's deadline (the trade's `metadata.expires_at`, never a hard-coded time) or when its trade no longer waits for us: re-read the trade from the marketplace before each send or re-send.
- Re-send only to the same verified partner, at most a named small number of times, with backoff, before the deadline. Never re-send after an unexpected cancellation (possible API-key scam): log a security alert and stop. Only an offer that ended undelivered and was created before the current deposit was listed is an earlier sale's, and is ignored ([why](../../../docs/bot-rules/relisting-after-a-cancelled-sale.md)).
- When the marketplace cancels or times out the trade while our Steam offer is still open, cancel the Steam offer at once, or the buyer gets the item for free.
- When the marketplace completes the trade while our Steam offer is still open, the buyer hasn't accepted: cancel the Steam offer as soon as the deadline has passed, and raise one `[sale-alert]` asking the owner to have support cancel the sale. Before the deadline, or while it is unknown, keep following.
- Never cancel by our own clock alone: while the marketplace keeps the trade open after the deadline, keep checking until it answers.
- When the trade is missing from the marketplace's list, cancel the open offer only after **two misses at least 3 minutes apart** (`MIN_MISS_GAP_MS`). A live status update showing the trade active delays the cancel by 3 minutes from its arrival, never longer.
- When the buyer declines and the marketplace isn't back at `Sending`, raise one `[sale-alert]` per offer, naming the deposit and its deadline.
- Never reverse a trade. Never log the trade-tracking token.
- Every sending step is an idempotent command that re-reads the marketplace and Steam before acting; events and the deposit reconciler dispatch the same commands (ADR-0006).
- Alerts are `Logger` messages at error level with a stable prefix.

### Inspecting a received item

- Read Steam once when the item arrives and, if nothing was found, once more when its trade lock ends (`TradeLockEnded`). Never poll, retry, or log in to Steam just for this.
- Read one item at a time per account.
- Find the item by the new asset id the trade gave it. When it isn't certain, announce nothing; an unknown value is `null`, never a guess.
- An error is only logged: it never affects accepting, receiving, listing or selling.

## Folders

- `domain/delivery/`: the `Delivery` aggregate, its value objects, its status lifecycle (transitions only through intention-revealing methods), its domain events (`events/`) and errors (`errors/`).
- `domain/offer-verification/`: `ReceivedOffer`, the `OfferVerificationPolicy`, its rules (`rules/`, one specification per rejection reason) and the `OfferVerdict`.
- `domain/sale-offer/`: the `Sale`, the sold item and the buyer's `TradeUrl`.
- `domain/sale-offer-verification/`: `SentOffer`, the `SaleOfferVerificationPolicy` and its rules, checked before confirming and while following an offer.
- `domain/sale-offer-follow-up/`: the `SaleOfferFollowUpPolicy` (a domain service) that decides the next `FollowUpStep` from the offer's status and the trade's `SaleTradePhase`, our own words for the marketplace's statuses.
- `domain/trade-tracking/`: the `TradeTrackingToken`, kept in a true private field and redacted from every string, JSON and inspect output.
- `application/<use-case>/`: one folder per intention (start, accept, confirm, mark received, cancel, dispute), holding its command, handler, the application events it produces, the listener that triggers it and the ports only it uses.
- `application/`: ports and errors shared by several use cases live at its root (`delivery.repository.ts`, `csg-trades.gateway.ts`, `steam-credentials.ts`).
- `infrastructure/`: gateway adapters, the in-memory repository, the command bus decorator for delivery steps, and the contracts `external/` implements (`steam/`, `http/csgoempire/`).
- `external/`: Steam session adapters (the only code importing the Steam libraries), the CSGOEmpire HTTP adapter, the credentials adapter and the DI modules.

## Rules

- Delivery depends only on `shared-kernel` (including its integration events in `shared-kernel/events/`) and the CSGOEmpire HTTP and WebSocket clients `trading/shared` binds, wired in `external/di/` (see the context map in `src/ARCHITECTURE.md`). It follows withdrawals from CSGOEmpire itself, and learns about sales only through `ItemSold`.
- Facts about a delivery are **domain events** recorded by the aggregate; outcomes that aren't a change of the aggregate (offer not found, scam offers found, offer cancelled, step failed) are **application events**. See "Events announce what happened" in `src/ARCHITECTURE.md`.
- Every step is idempotent: its handler checks the delivery's status first and does nothing when the step already happened, so a step can always be dispatched again.
- Delivery steps run outside the core trading flow (ADR-0002): its listeners dispatch through the delivery command bus, which reports a failed step as `DeliveryStepFailedEvent` instead of throwing. Never inject that bus anywhere else.
- Ports are split by role and owned by the use case that consumes them (interface segregation): a handler depends only on the Steam or marketplace actions it performs.
- Credentials are read per account through the `SteamCredentials` port, never from the environment directly.
- Other contexts use delivery only through its barrel (`index.ts`): events and DTO types, never commands (ADR-0007). Delivery uses other contexts only through their barrels or the integration events in `shared-kernel/events/`, except in its DI modules.
- Steam behaviour comes from the libraries' documentation, and CSGOEmpire contracts from its docs.
