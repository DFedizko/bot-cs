# Receiving a purchase

We won an item. The bot accepts the seller's Steam offer and tells CSGOEmpire that the item arrived.

| Starts when                                                                  | Repeats                          | Stops when                                                                  |
| ---------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------- |
| `trade_status` says "Sent" for a purchase, or the bot starts with one active | A check at once, then every 45 s | The item is received or disputed, the purchase ends, or its deadline passes |

```mermaid
sequenceDiagram
    autonumber
    participant E as CSGOEmpire
    participant D as Delivery
    participant S as Steam
    participant O as Other contexts
    E->>D: trade_status "Sent"
    D->>D: StartDeliveryCommand
    D-)O: PurchaseConfirmedEvent
    Note over O: RecordPurchaseCommand,<br/>EndParticipationsCommand (won),<br/>RecordPurchaseStepCommand
    D->>D: TrackDeliveryCommand
    loop at once, then every 45 s
        D->>D: AcceptDeliveryOfferCommand
        D->>S: read the received offers and verify each one
        opt a scam offer
            D->>D: ScamOffersFoundEvent, then CancelTradeOfferCommand
            D->>S: cancel it
            D->>D: TradeOfferCancelledEvent
        end
        alt no offer matches
            D->>D: DeliveryOfferNotFoundEvent, and wait for the next check
        else one matches
            D->>S: accept it
            D-)D: TradeOfferAcceptedEvent
            D->>D: ConfirmTradeOfferCommand
            D->>S: confirm it, if Steam asks
            D-)D: DeliveryConfirmedEvent
            D->>D: MarkDeliveryReceivedCommand
            D->>E: mark as received
            D-)O: ItemReceivedEvent
            Note over O: RecordReceiptCommand,<br/>RecordPurchaseStepCommand,<br/>InspectItemCommand
            D-)D: DeliveryReceivedEvent, then StopDeliveryTrackingCommand
            D-)D: DeliveryTrackingStoppedEvent
        end
        opt 5 min before the deadline, with no item
            D->>D: DisputeDeliveryCommand
            D->>S: look for the item among the accepted offers
            D->>E: dispute, if it never arrived
            D-)D: DeliveryDisputedEvent, then StopDeliveryTrackingCommand
        end
    end
```

`TradeOfferAcceptedEvent`, `DeliveryDisputedEvent` and `DeliveryFailedEvent` also publish `DeliveryProgressedEvent`, which the live page shows. `DeliveryStartedEvent` is published at step 2, but nobody listens to it.

## When something fails

- **Steam's rate limit:** the checks wait longer each time, up to 10 min. One last check still runs before a dispute.
- **Steam gave no clear answer to an accept:** the next check asks what happened to that offer before accepting another.
- **CSGOEmpire didn't hear "received":** every check tells it again. If it cancelled the purchase meanwhile, `DeliveryCancelledEvent` stops the tracking, with an alert.
- **The deadline passed:** an alert, then `StopDeliveryTrackingCommand`.
- **A step throws inside the delivery's own bus:** `DeliveryStepFailedEvent` is published. Nobody listens to it: it exists for the log.

**Code:** `src/contexts/delivery/infrastructure/controllers/withdrawal-tracking.dispatcher.ts`, `infrastructure/tracking/delivery-tracker.ts`, `application/`

**Next:** [purchase-end](purchase-end.md), [item-inspection](item-inspection.md), [trade-lock-end](trade-lock-end.md)
