# Selling an item

Somebody bought our item. The bot sends the Steam offer and tells CSGOEmpire.

| Starts when                                      | Repeats                                   | Stops when                                                 |
| ------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------- |
| The deposit reconciler publishes `ItemSoldEvent` | Again after 2 min while no offer was sent | The offer is sent and marked, or its deadline is too close |

```mermaid
sequenceDiagram
    autonumber
    participant P as Deposit
    participant D as Delivery
    participant S as Steam
    participant E as CSGOEmpire
    participant O as Trade records and Activity
    P->>P: PublishItemSoldCommand
    P-)O: ItemSoldEvent
    Note over O: RecordSaleCommand, RecordSaleStepCommand
    P-)D: ItemSoldEvent
    D->>D: SendSaleOfferCommand
    D->>E: is the trade still waiting for our offer?
    D->>S: did we already send an offer for it?
    alt it can be sent
        D->>S: send the offer, check it and confirm it
        D-)D: SaleOfferSentEvent
        D->>D: FollowSaleOfferCommand
        D-)P: SaleOfferSentEvent
        P->>P: MarkSaleSentCommand
        P->>E: mark as sent
        D-)O: SaleOfferSentEvent
        Note over O: RecordSaleStepCommand
    else it can't
        D-)D: SaleOfferNotSentEvent, with the reason
        Note over P,D: ItemSoldEvent comes again after 2 min
    end
```

## When something fails

- **Steam or CSGOEmpire is down:** `SaleOfferNotSentEvent` and an alert. The [deposit-reconciler](deposit-reconciler.md) announces the sale again after 2 min. Nobody listens to `SaleOfferNotSentEvent`.
- **An offer already exists:** the bot goes on with that one instead of sending another.
- **Less than 2 min to the deadline:** no offer is sent.
- **Marking as sent fails because CSGOEmpire is unavailable:** it tries again after 2, 5, 15 and 30 s, longer for a rate limit, then alerts. The next reconciler pass tries again.

**Code:** `src/contexts/delivery/application/send-sale-offer/`, `src/contexts/trading/deposit/application/mark-sale-sent/`

**Next:** [sale-offer-follow-up](sale-offer-follow-up.md)
