import type { QueryClient } from "@tanstack/react-query";
import type { BiddingPause } from "../../model/pause/bidding-pause";
import { biddingPauseKey } from "./bidding-pause-key";

export async function confirmBiddingPause(queryClient: QueryClient, accountId: string, confirmed: BiddingPause) {
    const queryKey = biddingPauseKey(accountId);
    await queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData<BiddingPause>(queryKey, (known) =>
        known?.paused === confirmed.paused && confirmed.since === null ? known : confirmed,
    );
    void queryClient.invalidateQueries({ queryKey });
}
