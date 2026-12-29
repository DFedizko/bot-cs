# CSGOEmpire: rules its API docs don't tell

Status numbers are CSGOEmpire's trade statuses. Dates are in UTC. "Production" means our bot's logs, and "account check" a read-only request with the real account.

## When the buyer never accepts our Steam offer

| Rule                                                                                                                                                                                                  | Source                | Date and hour        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | -------------------- |
| At the deadline the sale does **not** time out (9). Seconds later it goes to **13**, "The receiver was penalized on success trade.", with `metadata.verified_as_accepted_by_automation: false`        | Production, seen once | 2026-12-29 18:20 UTC |
| That status and its pending payout are expected, but they **don't mean we'll be paid**. The seller is paid only if the buyer really accepts and receives the item                                     | Support               | 2026-12-29 18:38 UTC |
| The seller may give the buyer more time, or cancel the Steam offer and ask support to cancel the sale. We know no way to cancel such a sale through the API                                           | Support               | 2026-12-29 18:38 UTC |
| **Our bot cancels the Steam offer as soon as the deadline ends**, so the buyer can't take the item later                                                                                              | Owner's decision      | 2026-12-29 18:46 UTC |
| When support cancels the sale, it goes from 13 to **8**, "Cancelled by admin. Reason: Buyer did not accept in time.", so 13 isn't always the end. The item can then be listed again, as a new deposit | Production, seen once | 2026-12-29 18:27 UTC |

## When a seller never sends what we bought

| Rule                                                                                                                                                                                                    | Source                   | Date and hour        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------- |
| If we don't dispute before `metadata.expires_at`, CSGOEmpire completes the trade (13), pays the seller and **penalizes us**: same message and same `verified_as_accepted_by_automation: false` as above | Production, seen once    | 2026-12-22 16:35 UTC |
| So 13 alone never proves that an item was delivered. Check `verified_as_accepted_by_automation` too                                                                                                     | Account check            | 2026-12-22 16:54 UTC |
| The deadline of that purchase was only about 31 minutes after the seller clicked send. Always use the trade's `expires_at`, never a fixed time                                                          | Production               | 2026-12-22 16:35 UTC |
| After the penalty we can't bid for about 30 minutes: "You are temporarily restricted from withdrawing or placing bids."                                                                                 | Production, seen once    | 2026-12-22 16:46 UTC |
| A dispute can still work after the deadline: the trade went from 13 to 8, "[Trading Automation] Trade is disputed and no trade offer was sent by seller to buyer", and the money came back              | Account check, seen once | 2026-12-22 16:54 UTC |

## Penalties and deadlines

Checked: 2026-12-29 18:22 UTC, in the help centre ([P2P system](https://help.csgoempire.com/en/articles/5341467-how-does-the-p2p-player-to-player-system-work), [trade punishments](https://help.csgoempire.com/en/articles/5276311-trade-punishments)), except where a rule has its own date.

- Penalties grow with each failure: 1% and 30 minutes, 2% and 1 hour, 4% and 2 hours, and so on. They reset after 48 hours.
- A seller who doesn't confirm the item as sent in time makes the trade fail, and the buyer is refunded.
- Reversing a completed trade through Steam blocks the account from the marketplace for good. For an exception, talk to support first.
- The seller has 30 minutes to send after an auction, and 12 hours after a normal sale (marketplace rules, 2026-12-02 14:40 UTC).

## Statuses and messages

| Rule                                                                                            | Source                | Date and hour        |
| ----------------------------------------------------------------------------------------------- | --------------------- | -------------------- |
| A normal sale went 2 → 4 → 3 → 5 → 13 in 25 seconds: 4 (Confirming) came **before** 3 (Sending) | Production, seen once | 2026-12-28 04:17 UTC |
| A purchase's invoice can have status **201**, "Processing": the purchase is still open          | Production            | 2026-12-23 00:36 UTC |
| "Completed by trading automation": CSGOEmpire finished the purchase itself                      | Production            | 2026-12-25 19:06 UTC |
| "The sender failed the trade and was penalized.": the seller failed, and the purchase is over   | Production            | 2026-12-23 01:04 UTC |
| "Trade canceled by depositor": we cancelled our own listing (8)                                 | Production            | 2026-12-26 15:27 UTC |

## Bids

| Rule                                                                                                                                                                                                                    | Source        | Date and hour        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------- |
| The most common refusal is 400 `bid_already_placed`: someone bid first. `data.next_bid` brings the next valid bid                                                                                                       | Production    | 2026-12-22 03:56 UTC |
| Auctions we won really closed 1 to 3 minutes **before** the end time sent with our bid. Never decide who won from that time                                                                                             | Production    | 2026-12-24 03:11 UTC |
| 400 `lock_timeout_exception` is a temporary failure and brings no `data`                                                                                                                                                | Production    | 2026-12-23 00:37 UTC |
| The `#` number in the site's transaction history is the **invoice id**: `invoice.id` in the reply to a bid, `data.id` in the transactions. A bid and its refund share it. It is neither the deposit id nor the trade id | Account check | 2026-12-22 16:54 UTC |
| 410 `auction_already_finished`: the auction is over                                                                                                                                                                     | Production    | 2026-12-24 20:31 UTC |
| 410 "The item you requested is no longer available. (1)", with a null `error_key`: someone else got it                                                                                                                  | Production    | 2026-12-22 09:36 UTC |

## Items

| Rule                                                                                                                                             | Source        | Date and hour        |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | -------------------- |
| For a commodity, such as a case, the seller may send **another identical copy**, with a different asset id. Skins must always be the exact asset | Production    | 2026-12-25 20:11 UTC |
| `fade_percentage` and `blue_percentage` come as text, such as `"81.85491887340200"`                                                              | Account check | 2026-12-29 15:39 UTC |
| Doppler and Gamma Doppler names end with the phase or gem: ` - Phase 2`, ` - Ruby`                                                               | Account check | 2026-12-29 04:28 UTC |
| The pattern's seed is never sent before we buy                                                                                                   | Account check | 2026-12-29 04:28 UTC |

## Prices and trade lock

| Rule                                                                                                                                                                        | Source                      | Date and hour        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------- |
| In our listings, the deposit's `suggested_price` (integer cents) **follows the market**, while `item.suggested_price` (decimal coins) stays as it was when listed           | Account check, one listing  | 2026-12-29 00:09 UTC |
| In our purchases, `item.suggested_price` stays the price of the day we bought                                                                                               | Account check, 22 purchases | 2026-12-29 00:09 UTC |
| `metadata.trade_protection_end_at` says when the lock ends. It always fell at 10 minutes past an hour, 10 to 66 minutes after receipt + 7 days: read it, never calculate it | Account check, 34 purchases | 2026-12-26 01:31 UTC |

## Requests

| Rule                                                             | Source     | Date and hour        |
| ---------------------------------------------------------------- | ---------- | -------------------- |
| 429 can come on `GET /trading/user/trades` right after a restart | Production | 2026-12-29 18:22 UTC |

## Not confirmed

- What status 15, `TimedOutButReversible`, means. We never received it (2026-12-29 18:46 UTC).
- Whether a sale at 13 without acceptance is ever credited (10) when nobody asks support (2026-12-29 18:46 UTC).
- Whether the coins of a bid come back a moment after we are outbid: a new bid half a second later was refused with `insufficient_balance`, although the balance covered it (seen once, 2026-12-27 04:14 UTC).
