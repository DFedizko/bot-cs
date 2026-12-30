# Late credits alert (job)

Warns the owner when CSGOEmpire should already have paid a sale.

| Starts when                                                                       | Repeats      | Stops when    |
| --------------------------------------------------------------------------------- | ------------ | ------------- |
| The last step of each [trade-records-reconciler](trade-records-reconciler.md) run | Every 10 min | The bot stops |

```mermaid
flowchart TD
    Run([End of a reconciler run]) --> Find[Find the sold items still not paid]
    Find --> Due{Reversal window known?}
    Due -- yes --> Window[Expected at the window's end]
    Due -- no --> Longest[Expected 8 days after the sale]
    Window --> Late{Late by 6 h or more?}
    Longest --> Late
    Late -- no --> Next([Next run])
    Late -- yes --> Told{Alerted in the last 24 h?}
    Told -- yes --> Next
    Told -- no --> Alert[Alert the owner]
    Alert --> Next
```

It runs no command and publishes no event: it only alerts.

**Code:** `src/contexts/trade-records/application/alert-late-credits/`, `domain/trade-record/expected-credit.ts`
