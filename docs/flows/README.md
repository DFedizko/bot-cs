# Flows of the bot

One file per flow. Open only the one you need.

## Start and connection

| Flow                                      | In one line                                       |
| ----------------------------------------- | ------------------------------------------------- |
| [bot-startup](bot-startup.md)             | What the bot turns on, in order, and how it stops |
| [market-connection](market-connection.md) | The WebSocket drops and returns                   |
| [catalog-loading](catalog-loading.md)     | The list of CS2 items goes to memory              |

## Buying

| Flow                                              | In one line                                     |
| ------------------------------------------------- | ----------------------------------------------- |
| [managing-wanted-items](managing-wanted-items.md) | The owner tells what to buy                     |
| [bidding-on-an-auction](bidding-on-an-auction.md) | A new item, up to our first bid                 |
| [answering-a-rival-bid](answering-a-rival-bid.md) | Somebody bids above us                          |
| [bid-retry](bid-retry.md)                         | A bid refused only for now                      |
| [buying-off-auction](buying-off-auction.md)       | An item with a fixed price                      |
| [participations-resume](participations-resume.md) | Back to the auctions we were in                 |
| [participations-sweep](participations-sweep.md)   | Forgetting auctions that ended                  |
| [account-sync](account-sync.md)                   | Balance and reserved money match CSGOEmpire     |
| [pausing-bidding](pausing-bidding.md)             | The owner pauses the bot                        |
| [auction-journal](auction-journal.md)             | Each auction's story, for the page and the log  |
| [evaluation-summary](evaluation-summary.md)       | How many items passed and why they were refused |
| [receiving-a-purchase](receiving-a-purchase.md)   | Accepting the seller's Steam offer              |
| [item-inspection](item-inspection.md)             | Pattern number, exact float and paint index     |
| [purchase-end](purchase-end.md)                   | CSGOEmpire closes the purchase                  |

## Selling

| Flow                                                | In one line                             |
| --------------------------------------------------- | --------------------------------------- |
| [listing-items](listing-items.md)                   | The owner puts items on sale            |
| [deposit-status-updates](deposit-status-updates.md) | Each status of a listed item            |
| [deposit-reconciler](deposit-reconciler.md)         | The next step of every active deposit   |
| [selling-an-item](selling-an-item.md)               | Sending the Steam offer to the buyer    |
| [sale-offer-follow-up](sale-offer-follow-up.md)     | Waiting for the buyer, or cancelling    |
| [sales-resume](sales-resume.md)                     | Open sales after a restart              |
| [trade-tracking-renewal](trade-tracking-renewal.md) | The token without which no sale is paid |

## Records and live page

| Flow                                                                      | In one line                          |
| ------------------------------------------------------------------------- | ------------------------------------ |
| [recording-a-trade](recording-a-trade.md)                                 | Events become facts                  |
| [trade-records-reconciler](trade-records-reconciler.md)                   | Facts we missed, from the history    |
| [trade-lock-end](trade-lock-end.md)                                       | A bought item can be sold            |
| [late-credits-alert](late-credits-alert.md)                               | A sale that should be paid already   |
| [reading-and-editing-trade-records](reading-and-editing-trade-records.md) | Trades page and dashboard            |
| [rebuilding-trade-records](rebuilding-trade-records.md)                   | The table built again from the facts |
| [live-activity](live-activity.md)                                         | What the auctions page sees          |

## Everything that runs by itself

| Runs                                                    | How often                                            | Stops                     |
| ------------------------------------------------------- | ---------------------------------------------------- | ------------------------- |
| [deposit-reconciler](deposit-reconciler.md)             | 60 s                                                 | When no deposit is active |
| [trade-records-reconciler](trade-records-reconciler.md) | 10 min after each run, and 30 s after a reconnection | With the bot              |
| [late-credits-alert](late-credits-alert.md)             | With each run of the reconciler above                | With the bot              |
| [trade-lock-end](trade-lock-end.md)                     | Once, at the end of each lock                        | After it runs             |
| [account-sync](account-sync.md)                         | 5 min                                                | With the bot              |
| [participations-sweep](participations-sweep.md)         | 60 s                                                 | With the bot              |
| [evaluation-summary](evaluation-summary.md)             | 60 s for the log, 1 s for the page                   | With the bot              |
| [receiving-a-purchase](receiving-a-purchase.md)         | 45 s for each purchase                               | When that purchase ends   |
| [sale-offer-follow-up](sale-offer-follow-up.md)         | 60 s, or 5 s right after a deadline                  | When no offer is followed |
| [trade-tracking-renewal](trade-tracking-renewal.md)     | 2 h before the token ends, at most 24 h              | With the bot              |
| [bid-retry](bid-retry.md)                               | 3 s or 61 s, 3 attempts in all                       | When the bid is settled   |
| [sales-resume](sales-resume.md)                         | 60 s, only while it fails                            | When it works             |
| [auction-journal](auction-journal.md)                   | Once per auction, 10 s after its end                 | After it runs             |

## How to read a diagram

- `SomethingCommand` changes state, `SomethingQuery` reads, `SomethingEvent` tells that it happened.
- Solid arrow: the caller waits. Open arrow (`-)`): it's published or started, and nobody waits.
- Contexts talk to each other only through events.
