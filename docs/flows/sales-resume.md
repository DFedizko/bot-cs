# Resuming sales after a restart

The followed offers live in memory, so at startup the bot finds its open sales again.

| Starts when    | Repeats                         | Stops when    |
| -------------- | ------------------------------- | ------------- |
| The bot starts | Every 60 s, only while it fails | It works once |

```mermaid
sequenceDiagram
    autonumber
    participant S as Startup
    participant D as Delivery
    participant E as CSGOEmpire
    participant T as Steam
    S->>D: ResumeSalesCommand
    D->>E: read the active sales
    D->>T: read the offers sent in the last 24 h
    loop each sale, the oldest listing first
        opt it still waits for our offer
            D->>D: SendSaleOfferCommand
        end
        opt it has an offer
            D->>D: FollowSaleOfferCommand
            D->>D: CheckSaleOfferCommand
        end
    end
    D->>D: alert about open offers that belong to no sale
    opt something failed
        S->>S: alert once, then try again every 60 s
    end
```

**Code:** `src/contexts/delivery/application/resume-sales/`, `infrastructure/controllers/sale-offers.startup-controller.ts`

**Next:** [sale-offer-follow-up](sale-offer-follow-up.md)
