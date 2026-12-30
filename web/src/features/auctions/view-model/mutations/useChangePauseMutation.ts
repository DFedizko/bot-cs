import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef } from "react";
import type { BiddingPauseService } from "../ports/bidding-pause.service";
import { biddingPauseKey } from "../queries/bidding-pause-key";
import { confirmBiddingPause } from "../queries/confirm-bidding-pause";

type PauseRequest = { paused: boolean };

const FAIL_WHEN_OFFLINE = "always";

export function useChangePauseMutation(service: BiddingPauseService, accountId: string) {
    const queryClient = useQueryClient();
    const currentRequest = useRef<PauseRequest | null>(null);
    const readAgain = () => void queryClient.invalidateQueries({ queryKey: biddingPauseKey(accountId) });

    const { mutate, reset, isPending, isError, variables } = useMutation({
        networkMode: FAIL_WHEN_OFFLINE,
        mutationFn: ({ paused }: PauseRequest) => service.change(accountId, paused),
        onSuccess: (_answer, request) => {
            if (currentRequest.current !== request) return readAgain();
            return confirmBiddingPause(queryClient, accountId, { paused: request.paused, since: null });
        },
        onError: readAgain,
        onSettled: (_answer, _error, request) => {
            if (currentRequest.current === request) currentRequest.current = null;
        },
    });

    const changeOnce = (paused: boolean) => {
        if (currentRequest.current) return;
        currentRequest.current = { paused };
        mutate(currentRequest.current);
    };

    const settle = useCallback(() => {
        currentRequest.current = null;
        reset();
    }, [reset]);

    const requested = isPending || isError ? variables.paused : null;
    return { changeOnce, settle, isPending, isError, requested };
}
