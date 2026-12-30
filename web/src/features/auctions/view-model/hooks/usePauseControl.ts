import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { BiddingPause } from "../../model/pause/bidding-pause";
import type { PauseControl } from "../../model/pause/pause-control";
import { useChangePauseMutation } from "../mutations/useChangePauseMutation";
import { useBiddingPauseService } from "../ports/bidding-pause.service";
import { confirmBiddingPause } from "../queries/confirm-bidding-pause";
import { useBiddingPauseQuery } from "../queries/useBiddingPauseQuery";

type LiveNews = { streamed: BiddingPause | null; isBotLost: boolean };

export function usePauseControl(accountId: string, { streamed, isBotLost }: LiveNews): PauseControl {
    const service = useBiddingPauseService();
    const queryClient = useQueryClient();
    const { data: pause = null, isError } = useBiddingPauseQuery(service, accountId);
    const { changeOnce, settle, isPending, isError: hasFailed, requested } = useChangePauseMutation(service, accountId);

    const isConfirmed = requested !== null && requested === pause?.paused;

    useEffect(() => {
        if (streamed) void confirmBiddingPause(queryClient, accountId, streamed);
    }, [accountId, queryClient, streamed]);

    useEffect(() => {
        if (isConfirmed) settle();
    }, [isConfirmed, settle]);

    return {
        pause,
        isBotLost,
        isChanging: isPending && !isConfirmed,
        isUnreadable: isError && pause === null,
        refused: hasFailed && !isConfirmed ? (requested ? "pause" : "resume") : null,
        change: () => {
            if (pause && !isBotLost) changeOnce(!pause.paused);
        },
    };
}
