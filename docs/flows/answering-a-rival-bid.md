# Answering a rival's bid

Somebody bids above us and the bot bids again, until its maximum.

| Starts when                                    | Repeats                 | Stops when                                             |
| ---------------------------------------------- | ----------------------- | ------------------------------------------------------ |
| The `auction_update` WebSocket message arrives | On every auction update | The next bid is above our maximum, or the auction ends |

```mermaid
sequenceDiagram
    autonumber
    participant E as CSGOEmpire
    participant B as Bidding
    participant A as Activity
    E->>B: auction_update
    B->>B: TrackAuctionUpdateCommand
    B-)A: AuctionChangedEvent, then FollowAuctionCommand
    alt no account of ours holds money for it, or the leader is ours
        B->>B: only follow the auction's new end
    else a rival is above our bid
        B->>B: give our reserved money back
        B->>B: OutbidEvent
        alt the next bid fits our maximum
            B->>B: PlaceBidCommand
            B->>E: place the bid
            B-)A: BidAnsweredEvent, then RecordBidAnswerCommand
            B->>B: BidPlacedEvent, then PurchaseAttemptedEvent
        else the next bid is above our maximum
            B->>B: EndParticipationsCommand (left)
            B-)A: AuctionEndedEvent, then EndAuctionCommand
        end
        B->>B: follow the auction's new end
    end
```

## Good to know

- Pausing bidding doesn't stop this flow: auctions that the bot already joined are still answered.
- A bid that we lose while disconnected is found by [account-sync](account-sync.md), which publishes `OutbidMissedEvent`.
- The failures of a bid are those of [bidding-on-an-auction](bidding-on-an-auction.md).

**Code:** `src/contexts/trading/bidding/application/track-auction-update/`, `place-bid/on-outbid-counter-bid.ts`
