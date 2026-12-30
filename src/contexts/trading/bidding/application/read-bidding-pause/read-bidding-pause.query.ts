import { Query } from "@/packages/building-blocks/query";
import type { ReadBiddingPauseResponse } from "./read-bidding-pause.response";

export class ReadBiddingPauseQuery extends Query<ReadBiddingPauseResponse> {
    static readonly QUERY_NAME = "read_bidding_pause";

    constructor(readonly accountId: number) {
        super();
    }
}
