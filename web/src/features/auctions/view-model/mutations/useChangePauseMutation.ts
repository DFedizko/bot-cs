import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef } from "react";
import type { BiddingPauseService } from "../ports/bidding-pause.service";
import { biddingPauseKey } from "../queries/bidding-pause-key";
import { confirmBiddingPause } from "../queries/confirm-bidding-pause";

const FAIL_WHEN_OFFLINE = "always";

export function useChangePauseMutation(service: BiddingPauseService, accountId: string) {
    const queryClient = useQueryClient();
    const isAsking = useRef(false);

    const { mutate, reset, isPending, isError, variables } = useMutation({
        networkMode: FAIL_WHEN_OFFLINE,
        mutationFn: (paused: boolean) => service.change(accountId, paused),
        onSuccess: (_answer, paused) => confirmBiddingPause(queryClient, accountId, { paused, since: null }),
        onError: () => void queryClient.invalidateQueries({ queryKey: biddingPauseKey(accountId) }),
        onSettled: () => {
            isAsking.current = false;
        },
    });

    const changeOnce = (paused: boolean) => {
        if (isAsking.current) return;
        isAsking.current = true;
        mutate(paused);
    };

    const settle = useCallback(() => {
        isAsking.current = false;
        reset();
    }, [reset]);

    return { changeOnce, settle, isPending, isError, requested: isPending || isError ? variables : null };
}
