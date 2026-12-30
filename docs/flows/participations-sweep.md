# Ending and sweeping participations (job)

How the bot forgets an auction it had joined, and the job that cleans up what was missed.

| Starts when                                         | Repeats    | Stops when    |
| --------------------------------------------------- | ---------- | ------------- |
| The bot starts (job), or something ends the auction | Every 60 s | The bot stops |

```mermaid
flowchart TD
    Start([Bot starts]) --> Timer[Wait 60 s]
    Timer --> Sweep[SweepParticipationsCommand]
    Sweep --> Over{Over for more than 5 min?}
    Over -- no --> Timer
    Over -- yes, expired --> Ender[Participation ender]
    Ender -. the job goes on .-> Timer
    Deleted[deleted_item WebSocket message] -- closed --> End[EndParticipationsCommand]
    Confirmed[PurchaseConfirmedEvent] -- won --> End
    Ended[PurchaseEndedEvent] -- won --> End
    Max[Next bid above our maximum] -- left --> End
    End --> Ender
    Ender --> Forget[Remove it from the database]
    Forget --> Event([ParticipationEndedEvent])
```

## Good to know

- The 5 minutes of grace leave time for the messages that end an auction the usual way.
- Nobody listens to `ParticipationEndedEvent` today.
- If the database can't remove one, the error is logged and the event is still published.

**Code:** `src/contexts/trading/bidding/application/end-auction-participation/`, `infrastructure/controllers/participations.startup.ts`
