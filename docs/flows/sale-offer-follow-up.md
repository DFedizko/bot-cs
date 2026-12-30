# Following a sent offer (job)

Checks each sent offer until the buyer accepts it or it must be cancelled.

| Starts when                                              | Repeats                                                                  | Stops when                                   |
| -------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------- |
| `SaleOfferSentEvent`, or [sales-resume](sales-resume.md) | Every 60 s; every 5 s in the 2 min after the deadline; on `trade_status` | No offer is being followed, or the bot stops |

```mermaid
flowchart TD
    Sent([SaleOfferSentEvent]) --> Follow[FollowSaleOfferCommand]
    Follow --> Wait[Wait for the timer or a trade_status]
    Wait --> Check[CheckSaleOfferCommand]
    Check --> Read[Read the offer on Steam and the trade on CSGOEmpire]
    Read --> State{What happened?}
    State -- buyer accepted --> Accepted([SaleOfferAcceptedEvent])
    Accepted --> Delivery[RecordDeliveryCommand]
    State -- still waiting --> Wait
    State -- trade ended or deadline passed, offer still open --> Cancel[Cancel the offer on Steam]
    Cancel --> Cancelled([SaleOfferCancelledEvent])
    Cancelled --> Ending[RecordDepositEndingCommand]
    State -- declined, time left --> Resend[SendSaleOfferCommand]
    Resend --> Sent
    State -- not confirmed yet --> Resend
    State -- cancelled, but not by us --> Alert[Alert: possible API key scam]
    Alert --> Cancelled
    State -- trade ended, offer already closed --> Done
    State -- declined, but the trade no longer waits for an offer --> Declined[Alert once]
    Declined --> Wait
    State -- declined, too late --> TooLate[Alert and stop following]
    Delivery --> Done([Stops following this offer])
    Ending --> Done
    TooLate --> Done
```

`SaleOfferAcceptedEvent` and `SaleOfferCancelledEvent` also run `RecordSaleStepCommand`, for the live page.

## When something fails

- **Rate limit:** every check waits, from 2 min up to 10 min. If the limit was CSGOEmpire's, an offer that must be cancelled is still checked.
- **The cancel fails:** one alert, and the next check tries again.
- **Declined:** the bot sends again after 15 s, then 1 min, then 3 min, and gives up with an alert after 3 times.
- **The trade isn't on CSGOEmpire's list:** the bot only believes it after 3 min without it.

**Code:** `src/contexts/delivery/infrastructure/tracking/sale-offer-watch.scheduler-adapter.ts`, `application/check-sale-offer/`, `domain/sale-offer-follow-up/`

**Rules behind it:** [relisting-after-a-cancelled-sale](../bot-rules/relisting-after-a-cancelled-sale.md)
