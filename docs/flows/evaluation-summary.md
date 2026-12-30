# Evaluation summary (jobs)

Hundreds of items pass every minute. Two timers turn them into short summaries.

| Starts when                                                  | Repeats                            | Stops when    |
| ------------------------------------------------------------ | ---------------------------------- | ------------- |
| The bot starts (log), or an unwanted item passes (live page) | Every 60 s (log), after 1 s (page) | The bot stops |

```mermaid
flowchart TD
    New[new_item WebSocket message] --> Evaluate[EvaluateItemCommand]
    Evaluate -- every verdict --> Tally[Count it in memory]
    Tally --> Minute[Every 60 s: log the counts and the top 5 refusal reasons]
    Minute --> Reset[Start counting from zero]
    Reset --> Tally
    Evaluate -- unwanted --> Seen[Count it for the live page]
    Seen --> Second[After 1 s: ItemsSeenEvent]
    Second --> Note[NoteCheckedItemsCommand]
```

## Good to know

- While bidding is paused, items are only counted as paused, and `ItemsSeenEvent` isn't published.
- The counts live in memory, so a restart loses at most the last minute.

**Code:** `src/contexts/trading/bidding/infrastructure/observability/evaluation-tally.logging-adapter.ts`, `infrastructure/announcements/evaluation-news.announcing-adapter.ts`
