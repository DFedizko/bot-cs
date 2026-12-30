import { useBiddingPauseService } from "./ports/bidding-pause.service";
import { useBiddingPauseQuery } from "./queries/useBiddingPauseQuery";

export type PausedMarkViewModel = ReturnType<typeof usePausedMarkViewModel>;

export function usePausedMarkViewModel(accountId: string) {
    const { data } = useBiddingPauseQuery(useBiddingPauseService(), accountId);
    return { isPaused: data?.paused ?? false };
}
