import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { BiddingPause } from "../../model/pause/bidding-pause";
import type { PauseControl } from "../../model/pause/pause-control";
import { useChangePauseMutation } from "../mutations/useChangePauseMutation";
import { useBiddingPauseService } from "../ports/bidding-pause.service";
import { confirmBiddingPause } from "../queries/confirm-bidding-pause";
import { useBiddingPauseQuery } from "../queries/useBiddingPauseQuery";

type LiveNews = { streamed: BiddingPause | null; isBotLost: boolean };

const nameRefusal = (failedToSet: boolean | null, pause: BiddingPause | null) => {
    if (failedToSet === null || failedToSet === pause?.paused) return null;
    return failedToSet ? "pause" : "resume";
};

export function usePauseControl(accountId: string, { streamed, isBotLost }: LiveNews): PauseControl {
    const service = useBiddingPauseService();
    const queryClient = useQueryClient();
    const { data: pause = null, isError } = useBiddingPauseQuery(service, accountId);
    const { changeOnce, isPending, failedToSet } = useChangePauseMutation(service, accountId);

    useEffect(() => {
        if (streamed) void confirmBiddingPause(queryClient, accountId, streamed);
    }, [accountId, queryClient, streamed]);

    return {
        pause,
        isBotLost,
        isChanging: isPending,
        isUnreadable: isError && pause === null,
        refused: nameRefusal(failedToSet, pause),
        change: () => {
            if (pause && !isBotLost) changeOnce(!pause.paused);
        },
    };
}
