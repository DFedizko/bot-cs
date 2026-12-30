import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { BiddingPauseService } from "../ports/bidding-pause.service";
import { biddingPauseKey } from "../queries/bidding-pause-key";
import { confirmBiddingPause } from "../queries/confirm-bidding-pause";

const CHANGE_PAUSE_KEY = "auctions-change-pause";
const FAIL_WHEN_OFFLINE = "always";

export function useChangePauseMutation(service: BiddingPauseService, accountId: string) {
    const queryClient = useQueryClient();
    const mutationKey = [CHANGE_PAUSE_KEY, accountId];

    const { mutate, isPending, isError, variables } = useMutation({
        mutationKey,
        networkMode: FAIL_WHEN_OFFLINE,
        mutationFn: (paused: boolean) => service.change(accountId, paused),
        onSuccess: (_answer, paused) => confirmBiddingPause(queryClient, accountId, { paused, since: null }),
        onError: () => void queryClient.invalidateQueries({ queryKey: biddingPauseKey(accountId) }),
    });

    const changeOnce = (paused: boolean) => {
        if (queryClient.isMutating({ mutationKey }) === 0) mutate(paused);
    };

    return { changeOnce, isPending, failedToSet: isError ? variables : null };
}
