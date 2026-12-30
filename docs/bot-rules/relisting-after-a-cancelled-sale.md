# Listing an item again after a cancelled sale

When an item is sold, the bot sends the buyer a Steam offer before a deadline. If a sale is cancelled and the item is listed again, the bot must send a new offer for the new sale. This file says when it does, when it refuses, and why.

CSGOEmpire's side (statuses, support, penalties) is in [`marketplace-rules.md`](../csgoempire/marketplace-rules.md#when-the-buyer-never-accepts-our-steam-offer). Dates are in UTC.

## The danger: the API-key scam

A scammer who gets the Steam API key or the session of our account can watch our offers. When we send an item to a buyer, the scammer cancels our offer and makes another one, for the same item, to an account of their own that looks like the buyer's. If we confirm it, the item is gone, and the buyer still waits for it.

From the outside, all we see is that **an offer we sent was cancelled and we didn't do it**. So when that happens in a sale, the bot stops, raises a security alert and sends nothing more for that sale. Sending again could give the scammer a second chance.

## The problem

1. A buyer never accepted our offer, and the offer was cancelled.
2. The sale was cancelled, and the item was listed again.
3. It sold again within 24 hours. The bot looked at the offers of the last 24 hours, found the cancelled one with the same item, and refused to send.
4. An item that isn't sent before the deadline gets our account punished.

The old offer had nothing to do with the new sale, but the bot couldn't tell.

## The rules

| Rule                                                                                                                                                                                           | Source                                | Date and hour        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | -------------------- |
| When the deadline ends and the buyer hasn't accepted, the bot cancels the Steam offer at once                                                                                                  | Owner's decision                      | 2026-12-29 18:46 UTC |
| An offer that ended without delivering the item, and was **created before the current deposit was listed**, is of an earlier sale: ignore it                                                   | Owner's decision                      | 2026-12-29 23:24 UTC |
| The deposit's own `created_at` is when the item was listed. It stays the same when the item is sold and sent. We assume the list of active trades, which the bot reads, carries the same value | Production, live messages of one sale | 2026-10-23 10:24 UTC |

## What happens, step by step

1. The deadline ends and the buyer hasn't accepted.
2. As soon as CSGOEmpire closes the sale, seconds later, the bot cancels the Steam offer and raises an alert (BC-98).
3. The owner asks CSGOEmpire's support to cancel the sale.
4. The owner lists the item again. It is a new deposit, with a new creation time.
5. The item is sold. The bot sees that the old offer is older than the new listing, ignores it, and sends one new offer to the new buyer, who may be the same person as before (BC-100).

It works the same when the owner cancelled the first offer by hand.

## Which old offers count

The bot looks only at the offers with the sold item that are still open, or that **changed in the last 24 hours**. An older one that already ended is never seen, so it never blocks.

| The old offer                              | Created before the listing                                                                           | Created after the listing, or at the same second                     |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Cancelled, or closed in another way        | Ignored                                                                                              | **Blocks**, with an alert                                            |
| Declined, or expired                       | Ignored, and not counted                                                                             | Counts for the limit of 2 re-sends; to another person, it **blocks** |
| Accepted                                   | **Blocks**: the item is gone. To the same buyer, it is only logged; to another person, with an alert | The same                                                             |
| Still open, to another person              | **Blocks**, with an alert                                                                            | **Blocks**, with an alert                                            |
| Still open, to the same buyer, and correct | Used again; no second offer                                                                          | Used again; no second offer                                          |

Two open offers with the item, or an open one with other items in it, also **block**, with an alert. An open offer is used again only when no other offer blocks.

When either time is missing, invalid or, for the listing, in the future, the bot treats the offer as one of the current sale. When in doubt, it blocks.

After a restart the bot uses the same rule to choose which offer to follow, so it doesn't mistake an old cancelled offer for a scam in the new sale. If CSGOEmpire still lists the cancelled sale beside the new one, and gives both listing times, the bot ends the old sale's offer first and keeps the two sales' offers apart.

### Why compare these two dates

- **Not the offer's last change.** A cancel can come after the new listing, from a scammer or from us. What says which sale an offer belongs to is when it was created.
- **Not the time of the sale.** The listing always comes before the sale, and an offer for this sale can't exist before the listing. It is the safest line to draw: nothing from the current sale can fall before it. One date is Steam's and the other CSGOEmpire's, so this trusts both clocks to be right within the minute or so between a listing and our offer.

## Alternatives refused

- **Removing the block.** The bot would send again after a scammer's cancel.
- **Looking back less than 24 hours.** An item can be sold minutes after it is listed again, so a shorter time would still block good sales, and it would also miss real scams.
- **Waiting 24 hours before listing again.** It costs a day of sales each time, and one day somebody forgets.
- **Remembering past sales in a table.** Steam and CSGOEmpire already give both dates. A table would be one more thing to keep right, and it wouldn't know the offers cancelled by hand.

## Consequences

- An item can be listed again as soon as support cancels the sale.
- **The block protects one sale, not the item.** If a scammer cancelled an offer, listing the item again starts from zero and the bot will send. So after a security alert, **secure the Steam account before listing anything again**: revoke the API key, sign out the other devices and change the password.
- A sale is still blocked when, after the listing, an offer with the item was cancelled, or went to someone else, or when an old offer is still open to another person or was accepted. The bot doesn't unblock it by itself.
- When the bot alerts that it didn't send, the owner must look at the sent offers on Steam before the deadline:
    - An offer the owner doesn't recognise: secure the account first, and send nothing until that is done.
    - An old offer still open: cancel it.
    - Then, if everything is safe, send the item by hand to the buyer's trade link shown on CSGOEmpire, or ask its support for help.
