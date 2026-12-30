import { useQuery } from "@tanstack/react-query";
import type { BiddingPauseService } from "../ports/bidding-pause.service";
import { biddingPauseKey } from "./bidding-pause-key";

export function useBiddingPauseQuery(service: BiddingPauseService, accountId: string) {
    return useQuery({ queryKey: biddingPauseKey(accountId), queryFn: () => service.read(accountId) });
}
