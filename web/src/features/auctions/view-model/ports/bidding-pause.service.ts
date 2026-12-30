import { definePort } from "@/shared/lib/define-port";
import type { BiddingPause } from "../../model/pause/bidding-pause";

const BIDDING_PAUSE_SERVICE_PORT = "BiddingPauseService";

export interface BiddingPauseService {
    read: (accountId: string) => Promise<BiddingPause>;
    change: (accountId: string, paused: boolean) => Promise<void>;
}

export const { Provider: BiddingPauseServiceProvider, usePort: useBiddingPauseService } =
    definePort<BiddingPauseService>(BIDDING_PAUSE_SERVICE_PORT);
